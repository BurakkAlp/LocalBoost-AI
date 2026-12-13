// Calls the Netlify Functions API (/api/*). If the API is not reachable (for example when the site
// is opened locally without the API), it falls back to the same generator in the browser.
import { buildStrategy, buildContent } from './generator.js';

async function post(path, body, timeoutMs = 30000) {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const res = await fetch(`/api/${path}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body), signal: ctrl.signal });
    if (!res.ok) throw new Error(`API ${path} returned ${res.status}`);
    return await res.json();
  } finally { clearTimeout(t); }
}

export async function generateStrategy(brief) {
  try { return await post('strategy', { brief }); }
  catch (e) { console.warn('[LocalBoost] strategy API unavailable, using browser demo generator:', e.message); return { mode: 'demo-browser', strategy: buildStrategy(brief) }; }
}

export async function generateContent(brief, campaign) {
  try { return await post('generate', { brief, campaign }); }
  catch (e) { console.warn('[LocalBoost] generate API unavailable, using browser demo generator:', e.message); return { mode: 'demo-browser', content: buildContent(brief, campaign) }; }
}

export async function notifyReview(draft, businessName) {
  try { return await post('notify', { draft, businessName }, 15000); }
  catch (e) { console.warn('[LocalBoost] notify API unavailable:', e.message); return { mode: 'demo-browser', sent: false, message: 'Notification simulated (API not reachable).' }; }
}

export function modeLabel(mode) {
  if (mode === 'ai') return 'AI-generated';
  if (mode === 'demo') return 'Demo mode (no AI key set)';
  return 'Demo mode (offline)';
}
