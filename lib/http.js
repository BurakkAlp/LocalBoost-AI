export async function readJSON(req) { try { return await req.json(); } catch { return {}; } }
export const json = (body, status = 200) => Response.json(body, { status, headers: { 'Cache-Control': 'no-store' } });
const str = (v, max = 400) => (typeof v === 'string' ? v.slice(0, max) : '');
// Keep only the fields we use and cap their length (inputs come from the browser).
export function cleanBrief(b = {}) {
  return {
    name: str(b.name, 80), type: str(b.type, 20), location: str(b.location, 80), description: str(b.description, 600), audience: str(b.audience, 120),
    voice: str(b.voice, 60), offer: str(b.offer, 160), language: str(b.language, 20), channel: str(b.channel, 20),
    goals: Array.isArray(b.goals) ? b.goals.slice(0, 6).map((x) => str(x, 60)) : [], challenges: Array.isArray(b.challenges) ? b.challenges.slice(0, 6).map((x) => str(x, 60)) : [],
    colors: Array.isArray(b.colors) ? b.colors.slice(0, 3).map((x) => (/^#[0-9a-f]{6}$/i.test(x) ? x : '#1B5E3A')) : undefined,
    weeklyTarget: Math.max(1, Math.min(7, parseInt(b.weeklyTarget, 10) || 3))
  };
}
export function cleanCampaign(c = {}) {
  return { offer: str(c.offer, 160), channel: str(c.channel, 20), format: str(c.format, 40), contentType: str(c.contentType, 40), audience: str(c.audience, 120),
    tone: str(c.tone, 60), direction: str(c.direction, 300), variant: parseInt(c.variant, 10) || 0 };
}
