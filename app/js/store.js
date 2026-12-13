// LocalBoost AI – simple state store kept in the browser (localStorage).
// Prototype note: data stays in this browser. A database (e.g. Netlify DB / Supabase) is planned for a later version.
import { buildStrategy } from './generator.js';

const KEY = 'localboost.v1';

export function mondayOf(d) { const x = new Date(d); x.setHours(0, 0, 0, 0); const day = (x.getDay() + 6) % 7; x.setDate(x.getDate() - day); return x; }
export function iso(d) { const x = new Date(d); return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`; }
export function addDays(d, n) { const x = new Date(d); x.setDate(x.getDate() + n); return x; }
export const uid = () => Math.random().toString(36).slice(2, 10);

export const SAMPLE_INSIGHTS = {
  sample: true, periodDays: 28,
  totals: { posts: 6, reach: 1200, interactions: 168 },
  posts: [
    { id: 'P1', type: 'General update', interactions: 18 },
    { id: 'P2', type: 'Promotion', interactions: 42 },
    { id: 'P3', type: 'General update', interactions: 12 },
    { id: 'P4', type: 'Promotion', interactions: 35 },
    { id: 'P5', type: 'Behind the scenes', interactions: 46 },
    { id: 'P6', type: 'Question', interactions: 15 }
  ],
  profile: { bio: 'Coffee, conversation, and neighborhood moments.', description: true, contact: false, hours: false }
};

function seed() {
  const brief = {
    name: 'Olive & Bean Café', type: 'cafe', location: 'Istanbul',
    description: 'A neighborhood café serving students and nearby professionals. We want to promote our iced lattes and bring more local visitors into the café.',
    audience: 'Students & nearby professionals', voice: 'Warm, friendly, clear', offer: '20% off iced lattes this Friday',
    goals: ['Increase local visibility', 'Save planning time'],
    challenges: ['Irregular posting', 'Not enough content ideas', 'Unsure what performs'],
    colors: ['#1B5E3A', '#F7F3E8', '#8B5E3C'], language: 'English', channel: 'Instagram', weeklyTarget: 3
  };
  const mon = mondayOf(new Date());
  const mk = (offset, time, contentType, title, headline, subline, caption, status) => ({
    id: uid(), date: iso(addDays(mon, offset)), time, channel: 'Instagram', format: 'Square post (1:1)', contentType, title,
    headline, subline, caption, status, colors: brief.colors, icon: 'cup', businessName: brief.name,
    automation: { saved: true, notified: status !== 'draft', notifyMode: 'demo' }, createdAt: Date.now()
  });
  return {
    brief,
    strategy: buildStrategy(brief),
    drafts: [
      mk(0, '09:00', 'Promotion', 'Friday offer', 'Friday treat', '20% off iced lattes',
        'Your Friday pick-me-up: enjoy 20% off iced lattes at Olive & Bean Café this Friday. Bring a friend and take a coffee break.', 'needs_review'),
      mk(2, '12:30', 'Behind the scenes', 'Behind the café', 'How we make it', 'At Olive & Bean Café',
        'A quick look at how we prepare for a busy morning: fresh beans, steady hands and a lot of ice. Made fresh, every day.', 'draft'),
      mk(4, '10:00', 'Engagement', 'Coffee break', 'Tag a friend', 'Who would you bring to Olive & Bean Café?',
        'Take a coffee break at Olive & Bean Café. Who is your go-to café buddy? Tag them below. 👇', 'needs_review')
    ],
    insightsLoaded: false,
    automationLog: []
  };
}

let state;
export function load() {
  try { state = JSON.parse(localStorage.getItem(KEY)) || seed(); } catch { state = seed(); }
  return state;
}
export function get() { return state || load(); }
export function save() { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { /* storage may be unavailable */ } }
export function update(fn) { fn(get()); save(); }
export function reset() { state = seed(); save(); return state; }
