import { getList, postUsername } from '../server/handlers.js';

const initDataOf = (req) => req.headers['x-telegram-init-data'] ?? '';

/** GET /api/usernames — история; POST — добавить юзернейм */
export default async function handler(req, res) {
  try {
    if (req.method === 'GET') {
      const result = await getList(initDataOf(req));
      return res.status(result.status).json(result.body);
    }
    if (req.method === 'POST') {
      const result = await postUsername(initDataOf(req), req.body ?? {});
      return res.status(result.status).json(result.body);
    }
    res.setHeader('Allow', 'GET, POST');
    return res.status(405).json({ error: 'method_not_allowed' });
  } catch (err) {
    console.error('[api] error:', err);
    return res.status(500).json({ error: 'internal_error' });
  }
}
