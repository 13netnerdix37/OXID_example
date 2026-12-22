import { health } from '../server/handlers.js';

/** GET /api/health — проверка живости API */
export default async function handler(_req, res) {
  try {
    const result = await health();
    res.status(result.status).json(result.body);
  } catch (err) {
    console.error('[api] error:', err);
    res.status(500).json({ error: 'internal_error' });
  }
}
