// POST /api/notify – Workflow B: forwards "draft ready for review" to an n8n Webhook (set N8N_WEBHOOK_URL in Netlify).
import { env } from '../../lib/ai.js';
import { readJSON, json } from '../../lib/http.js';

export default async (req) => {
  const { draft = {}, businessName = '' } = await readJSON(req);
  const payload = {
    event: 'draft_ready_for_review', businessName: String(businessName).slice(0, 80),
    draft: { id: String(draft.id || ''), title: String(draft.title || '').slice(0, 80), date: String(draft.date || ''), time: String(draft.time || ''),
      channel: String(draft.channel || ''), caption: String(draft.caption || '').slice(0, 2200), status: 'needs_review' },
    sentAt: new Date().toISOString()
  };
  const url = env('N8N_WEBHOOK_URL');
  if (!url) return json({ mode: 'demo', sent: false, message: 'n8n webhook not configured – notification skipped.' });
  try {
    const res = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload), signal: AbortSignal.timeout(10000) });
    if (!res.ok) throw new Error(`n8n returned ${res.status}`);
    return json({ mode: 'n8n', sent: true, message: 'Review notification sent via n8n.' });
  } catch (e) {
    console.warn(`notify: n8n call failed – ${e.message}`);
    return json({ mode: 'n8n', sent: false, message: `n8n notification failed: ${e.message}` });
  }
};
export const config = { path: '/api/notify', method: 'POST' };
