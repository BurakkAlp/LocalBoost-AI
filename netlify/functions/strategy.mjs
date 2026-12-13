// POST /api/strategy – weekly strategy from the business brief.
import { buildStrategy } from '../../app/js/generator.js';
import { aiEnabled, chatJSON } from '../../lib/ai.js';
import { readJSON, json, cleanBrief } from '../../lib/http.js';

const SYSTEM = `You are LocalBoost AI, a social media assistant for small local businesses.
Return ONLY a JSON object with this exact shape:
{"priorities":{"goal":string,"audience":string,"campaign":string},
 "actions":[{"challenge":string,"try":string,"weekly":string}],
 "weekPlan":[{"day":"Monday".."Sunday","type":"Promotion"|"Behind the scenes"|"Engagement"|"Community"|"Tip","plan":string}],
 "campaign":{"offer":string,"objective":string,"audience":string,"voice":string},
 "measures":["Publishing consistency","Reach","Interactions"],"summary":string}
Rules: one action per challenge given; weekPlan length equals weeklyTarget; plans are short (max 12 words), practical and realistic for a small owner;
never promise results; write in the language requested by the brief.`;

export default async (req) => {
  const { brief } = await readJSON(req);
  const b = cleanBrief(brief);
  if (!b.name) return json({ error: 'brief.name is required' }, 400);
  if (aiEnabled()) {
    try {
      const s = await chatJSON(SYSTEM, `Business brief:\n${JSON.stringify(b, null, 2)}`);
      if (s && Array.isArray(s.weekPlan) && s.weekPlan.length && s.priorities) return json({ mode: 'ai', strategy: { ...buildStrategy(b), ...s } });
      throw new Error('Unexpected AI response shape');
    } catch (e) { console.warn(`strategy: AI failed, using demo generator – ${e.message}`); return json({ mode: 'demo', aiError: e.message, strategy: buildStrategy(b) }); }
  }
  return json({ mode: 'demo', strategy: buildStrategy(b) });
};
export const config = { path: '/api/strategy', method: 'POST' };
