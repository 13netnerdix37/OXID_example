import { deleteUsername } from '../../server/handlers.js';

/** DELETE /api/usernames/:index — удалить юзернейм по индексу */
export default async function handler(req, res) {
  try {
    if (req.method !== 'DELETE') {
      res.setHeader('Allow', 'DELETE');
      return res.status(405).json({ error: 'method_not_allowed' });
    }
    const initData = req.headers['x-telegram-init-data'] ?? '';
    const result = await deleteUsername(initData, req.query.index);
    return res.status(result.status).json(result.body);
  } catch (err) {
    console.error('[api] error:', err);
    return res.status(500).json({ error: 'internal_error' });
  }
}
