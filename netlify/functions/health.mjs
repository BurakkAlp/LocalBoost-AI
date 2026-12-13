// GET /api/health – shows whether the AI key and n8n webhook are configured (never returns the secrets).
import { aiConfig, env } from '../../lib/ai.js';
import { json } from '../../lib/http.js';
export default async () => { const c = aiConfig(); return json({ ok: true, ai: !!c.key, model: c.key ? c.model : null, n8n: !!env('N8N_WEBHOOK_URL'), time: new Date().toISOString() }); };
export const config = { path: '/api/health', method: 'GET' };
