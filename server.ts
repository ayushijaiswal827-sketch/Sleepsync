import fs from 'node:fs';
import path from 'node:path';
import express, {
  type NextFunction,
  type Request,
  type Response,
} from 'express';
import { ENV } from './server/config/env.ts';
import {
  closeDatabase,
  getDatabase,
  getDatabaseFileStats,
} from './server/db/database.ts';
import { authRouter } from './server/routes/authRoutes.ts';
import { preferencesRouter } from './server/routes/preferencesRoutes.ts';
import { sleepLogRouter } from './server/routes/sleepLogRoutes.ts';
import { HttpError } from './server/validation/sleepValidation.ts';

export async function createServerApp() {
  // Initialize SQLite database & tables on startup
  getDatabase();

  const app = express();

  app.set('trust proxy', 1);
  app.disable('x-powered-by');
  app.use(express.json({ limit: '100kb' }));

  // Health & architecture check (no external APIs or AI services)
  app.get('/api/health', (_req: Request, res: Response) => {
    const dbStats = getDatabaseFileStats();
    res.status(200).json({
      status: 'ok',
      service: 'sleepsync-api',
      database: {
        engine: 'sqlite',
        path: path.relative(process.cwd(), dbStats.dbPath) || dbStats.dbPath,
        sizeBytes: dbStats.sizeBytes,
      },
      external_apis: false,
      ai_services: false,
    });
  });

  // Authentication & REST API routes
  app.use('/api/auth', authRouter);
  app.use('/api/sleep-logs', sleepLogRouter);
  app.use('/api/preferences', preferencesRouter);

  // Return JSON 404 for unknown /api/* paths
  app.use('/api', (_req: Request, res: Response) => {
    res.status(404).json({ error: 'API endpoint not found.' });
  });

  // Global error handler for API validation, auth errors, JSON syntax errors, and unexpected failures
  app.use(
    (err: unknown, req: Request, res: Response, next: NextFunction): void => {
      if (res.headersSent) {
        next(err);
        return;
      }

      if (err instanceof HttpError) {
        res.status(err.statusCode).json({
          error: err.message,
          ...(err.details ? { details: err.details } : {}),
        });
        return;
      }

      if (
        err instanceof SyntaxError &&
        'status' in err &&
        (err as { status?: number }).status === 400
      ) {
        res.status(400).json({
          error: 'Malformed JSON request body.',
        });
        return;
      }

      if (req.path.startsWith('/api')) {
        console.error('[SleepSync API Error]', err);
        res.status(500).json({
          error: 'Internal server error while processing your request.',
        });
        return;
      }

      next(err);
    }
  );

  if (ENV.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    const indexHtml = path.join(distDir, 'index.html');
    app.use(express.static(distDir));
    app.get('/{*splat}', (_req: Request, res: Response) => {
      if (fs.existsSync(indexHtml)) {
        res.sendFile(indexHtml);
      } else {
        res.status(404).send('Production build not found. Run npm run build.');
      }
    });
  }

  return app;
}

async function startServer() {
  const app = await createServerApp();
  const server = app.listen(ENV.PORT, '0.0.0.0', () => {
    console.log(
      `SleepSync server running on http://localhost:${ENV.PORT} (${ENV.NODE_ENV})`
    );
  });

  const shutdown = () => {
    server.close(() => {
      closeDatabase();
      process.exit(0);
    });
  };

  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

startServer().catch((err) => {
  console.error('Failed to start SleepSync server:', err);
  closeDatabase();
  process.exit(1);
});
