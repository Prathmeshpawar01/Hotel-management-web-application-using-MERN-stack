import fs from 'node:fs';
import path from 'node:path';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import morgan from 'morgan';
import { env } from './config/env.js';
import routes from './routes/index.js';
import { apiLimiter } from './middleware/rateLimit.js';
import { csrfProtect } from './middleware/csrf.js';
import { notFound } from './middleware/notFound.js';
import { errorHandler } from './middleware/errorHandler.js';
import { clearHotelContextCache } from './services/ai/hotelContext.js';

/** Builds the Express app. Kept separate from server.js so tests can use it without opening a port. */
export function createApp() {
  const app = express();
  if (env.TRUST_PROXY > 0) app.set('trust proxy', env.TRUST_PROXY); // real visitor IPs behind a hosting proxy

  // Secure HTTP headers. The Content Security Policy lists exactly what the website may load:
  // its own files, Google Fonts, and images from https addresses (admins can paste image URLs).
  app.use(
    helmet({
      contentSecurityPolicy: {
        directives: {
          defaultSrc: ["'self'"],
          scriptSrc: ["'self'"],
          styleSrc: ["'self'", "'unsafe-inline'", 'https://fonts.googleapis.com'], // toast messages add inline styles
          fontSrc: ["'self'", 'https://fonts.gstatic.com'],
          imgSrc: ["'self'", 'data:', 'https:'],
          connectSrc: ["'self'"],
          objectSrc: ["'none'"],
          frameAncestors: ["'none'"],
          baseUri: ["'self'"],
          formAction: ["'self'"],
        },
      },
    })
  );
  app.use(cors({ origin: env.CLIENT_URL, credentials: true })); // only our frontend may call the API with cookies
  app.use(express.json({ limit: '100kb' }));
  app.use(cookieParser());
  if (env.NODE_ENV === 'development') app.use(morgan('dev')); // request log in the terminal

  // Admin-uploaded images. Random file names, no directory listing, no hidden files.
  fs.mkdirSync(env.UPLOAD_DIR, { recursive: true });
  app.use('/uploads', express.static(env.UPLOAD_DIR, { index: false, dotfiles: 'deny', maxAge: '7d' }));

  // API responses can contain personal data: never let browsers or proxies store them.
  app.use('/api', (_req, res, next) => {
    res.set('Cache-Control', 'no-store');
    next();
  });

  // When staff change hotel facts, refresh the AI assistant's fact sheet straight away.
  const FACT_ROUTES = ['/hotel', '/rooms', '/food-items', '/food-categories', '/services'];
  app.use('/api', (req, res, next) => {
    if (req.method !== 'GET' && FACT_ROUTES.some((route) => req.path.startsWith(route))) {
      res.on('finish', () => {
        if (res.statusCode < 400) clearHotelContextCache();
      });
    }
    next();
  });

  app.use('/api', apiLimiter, csrfProtect, routes);

  // Production: serve the built React app. Any page address that is not /api or /uploads
  // returns index.html, and React Router shows the right page.
  if (env.SERVE_FRONTEND) {
    const indexFile = path.join(env.FRONTEND_DIST, 'index.html');
    if (fs.existsSync(indexFile)) {
      app.use(
        express.static(env.FRONTEND_DIST, {
          index: false,
          setHeaders: (res, filePath) => {
            // Vite gives built files unique names, so they can be cached for a long time.
            if (filePath.includes(`${path.sep}assets${path.sep}`)) res.set('Cache-Control', 'public, max-age=31536000, immutable');
          },
        })
      );
      app.use((req, res, next) => {
        if (req.method !== 'GET' || req.path.startsWith('/api') || req.path.startsWith('/uploads')) return next();
        res.set('Cache-Control', 'no-cache');
        res.sendFile(indexFile);
      });
    } else {
      console.warn(`SERVE_FRONTEND is true but ${indexFile} was not found. Run "npm run build" in the frontend folder.`);
    }
  }

  app.use(notFound);
  app.use(errorHandler);

  return app;
}
