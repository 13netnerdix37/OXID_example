import { postReject } from '../../server/handlers.js';

/** POST /api/usernames/reject — отказ от нового юзернейма */
export default async function handler(req, res) {
  try {
    if (req.method !== 'POST') {
      res.setHeader('Allow', 'POST');
      return res.status(405).json({ error: 'method_not_allowed' });
    }
    const initData = req.headers['x-telegram-init-data'] ?? '';
    const result = await postReject(initData, req.body ?? {});
    return res.status(result.status).json(result.body);
  } catch (err) {
    console.error('[api] error:', err);
    return res.status(500).json({ error: 'internal_error' });
  }
}
