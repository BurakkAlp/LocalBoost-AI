// POST /api/generate – headline, subline, caption, hashtags and ideas for one post.
import { buildContent } from '../../app/js/generator.js';
import { aiEnabled, chatJSON } from '../../lib/ai.js';
import { readJSON, json, cleanBrief, cleanCampaign } from '../../lib/http.js';

const SYSTEM = `You are LocalBoost AI, writing social media posts for a small local business.
Return ONLY a JSON object: {"headline":string,"subline":string,"caption":string,"hashtags":[string],"ideas":[string],"altText":string}
Rules:
- headline: max 3 words, catchy, fits on a square image (e.g. "Friday treat").
- subline: max 5 words, the key offer or message (e.g. "20% off iced lattes").
- caption: 1–3 short sentences, max 280 characters, in the requested tone, includes the offer details exactly as given, ends with a simple call to action. No hashtags inside the caption.
- hashtags: 3–5 relevant hashtags. ideas: 3 short extra content ideas for the same week.
- Never invent prices, discounts, dates or facts that are not in the input. Write in the brief's language.`;

export default async (req) => {
  const body = await readJSON(req);
  const b = cleanBrief(body.brief); const c = cleanCampaign(body.campaign);
  if (!b.name) return json({ error: 'brief.name is required' }, 400);
  const base = buildContent(b, c);
  if (aiEnabled()) {
    try {
      const r = await chatJSON(SYSTEM, `Business brief:\n${JSON.stringify(b, null, 2)}\n\nCampaign:\n${JSON.stringify(c, null, 2)}\n\nVariation number: ${c.variant} (give a different angle for each number).`);
      if (!r.caption || !r.headline) throw new Error('Unexpected AI response shape');
      const content = {
        ...base,
        headline: String(r.headline).slice(0, 30), subline: String(r.subline || base.subline).slice(0, 40), caption: String(r.caption).slice(0, 2200),
        hashtags: Array.isArray(r.hashtags) ? r.hashtags.slice(0, 6).map((h) => (String(h).startsWith('#') ? String(h) : '#' + h).replace(/\s+/g, '')) : base.hashtags,
        ideas: Array.isArray(r.ideas) ? r.ideas.slice(0, 4).map(String) : base.ideas, altText: r.altText ? String(r.altText) : base.altText
      };
      return json({ mode: 'ai', content });
    } catch (e) { console.warn(`generate: AI failed, using demo generator – ${e.message}`); return json({ mode: 'demo', aiError: e.message, content: base }); }
  }
  return json({ mode: 'demo', content: base });
};
export const config = { path: '/api/generate', method: 'POST' };
