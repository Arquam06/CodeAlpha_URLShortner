import { AppError } from '../utils/urlValidator.js';

/**
 * Handles unmatched API routes and unknown short links.
 */
export function notFoundHandler(req, res) {
  if (req.path.startsWith('/api')) {
    return res.status(404).json({
      error: 'API endpoint not found.',
    });
  }

  if (req.accepts('html')) {
    return res.status(404).send(`<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Link Not Found | SnipLink</title>
  <style>
    body {
      margin: 0;
      min-height: 100vh;
      display: grid;
      place-items: center;
      font-family: Inter, system-ui, -apple-system, sans-serif;
      background: #f8fafc;
      color: #0f172a;
      padding: 24px;
    }
    .card {
      max-width: 440px;
      background: #ffffff;
      border: 1px solid #e2e8f0;
      border-radius: 16px;
      padding: 32px;
      text-align: center;
      box-shadow: 0 10px 30px rgba(15, 23, 42, 0.06);
    }
    .badge {
      display: inline-block;
      padding: 4px 12px;
      border-radius: 999px;
      background: #fee2e2;
      color: #b91c1c;
      font-size: 12px;
      font-weight: 600;
      margin-bottom: 12px;
    }
    h1 { margin: 0 0 8px; font-size: 22px; }
    p { margin: 0 0 24px; color: #475569; line-height: 1.5; font-size: 15px; }
    a {
      display: inline-block;
      padding: 10px 18px;
      border-radius: 10px;
      background: #2563eb;
      color: #ffffff;
      text-decoration: none;
      font-weight: 600;
      font-size: 14px;
    }
    a:hover { background: #1d4ed8; }
  </style>
</head>
<body>
  <main class="card">
    <span class="badge">404 &middot; Not Found</span>
    <h1>Short link not found</h1>
    <p>This short URL does not exist or may have been removed by its owner.</p>
    <a href="/">Go to SnipLink Dashboard</a>
  </main>
</body>
</html>`);
  }

  return res.status(404).json({ error: 'Short URL not found.' });
}

/**
 * Centralized Express error-handling middleware.
 */
export function errorHandler(err, _req, res, _next) {
  if (err?.type === 'entity.parse.failed') {
    return res.status(400).json({
      error: 'Malformed JSON request body.',
    });
  }

  if (err instanceof AppError) {
    return res.status(err.statusCode).json({
      error: err.message,
    });
  }

  if (err?.code === 'SQLITE_CONSTRAINT_UNIQUE') {
    return res.status(409).json({
      error: 'Short alias already exists. Please choose another alias.',
    });
  }

  console.error('[Server Error]', err);
  return res.status(500).json({
    error: 'An unexpected server error occurred.',
  });
}
