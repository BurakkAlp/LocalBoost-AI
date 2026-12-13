// Calls any OpenAI-compatible chat-completions API (Google Gemini, OpenAI, Azure OpenAI, Groq …).
// Configure in Netlify → Site configuration → Environment variables:
//   AI_API_KEY   – your API key (required for real AI; without it the API runs in demo mode)
//   AI_BASE_URL  – e.g. https://generativelanguage.googleapis.com/v1beta/openai  (Gemini)
//                       https://api.openai.com/v1                                  (OpenAI)
//   AI_MODEL     – model name shown by your provider
export const env = (k) => (globalThis.Netlify?.env?.get(k)) ?? process.env[k];
export function aiConfig() {
  return {
    key: env('AI_API_KEY') || '',
    base: (env('AI_BASE_URL') || 'https://generativelanguage.googleapis.com/v1beta/openai').replace(/\/+$/, ''),
    model: env('AI_MODEL') || 'gemini-3.8-flash'
  };
}
export const aiEnabled = () => !!aiConfig().key;

function extractJSON(text) {
  const t = String(text || '').replace(/```json|```/g, '');
  const a = t.indexOf('{'); const b = t.lastIndexOf('}');
  if (a < 0 || b < a) throw new Error('No JSON object in AI response');
  return JSON.parse(t.slice(a, b + 1));
}

export async function chatJSON(system, user, { timeoutMs = 25000 } = {}) {
  const { key, base, model } = aiConfig();
  if (!key) throw new Error('AI_API_KEY not set');
  const headers = { 'Content-Type': 'application/json' };
  if (/azure\.com/i.test(base)) headers['api-key'] = key; else headers.Authorization = `Bearer ${key}`;
  const body = { model, temperature: 0.8, messages: [{ role: 'system', content: system }, { role: 'user', content: user }], response_format: { type: 'json_object' } };
  const call = async (b) => {
    const ctrl = new AbortController(); const t = setTimeout(() => ctrl.abort(), timeoutMs);
    try {
      const res = await fetch(`${base}/chat/completions`, { method: 'POST', headers, body: JSON.stringify(b), signal: ctrl.signal });
      const txt = await res.text();
      if (!res.ok) { const e = new Error(`AI provider returned ${res.status}: ${txt.slice(0, 300)}`); e.status = res.status; throw e; }
      return JSON.parse(txt);
    } finally { clearTimeout(t); }
  };
  let data;
  try { data = await call(body); }
  catch (e) { if (e.status === 400) { const { response_format, ...rest } = body; data = await call(rest); } else throw e; }
  return extractJSON(data.choices?.[0]?.message?.content);
}
