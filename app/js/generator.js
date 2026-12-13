// LocalBoost AI – rule-based content generator.
// Used in "demo mode" when no AI key is configured, and as a fallback if the AI call fails.
// The same file is imported by the Netlify Functions, so the browser and the API behave the same way.

const TYPES = {
  cafe:       { label: 'Café & beverages', noun: 'café',       icon: 'cup',      product: 'coffee',    visit: 'drop by for a coffee break' },
  restaurant: { label: 'Restaurant',       noun: 'restaurant', icon: 'fork',     product: 'dish',      visit: 'book a table' },
  salon:      { label: 'Beauty salon',     noun: 'salon',      icon: 'scissors', product: 'treatment', visit: 'book your appointment' },
  barber:     { label: 'Barbershop',       noun: 'barbershop', icon: 'scissors', product: 'cut',       visit: 'book your chair' },
  gym:        { label: 'Gym & fitness',    noun: 'gym',        icon: 'dumbbell', product: 'class',     visit: 'come try a session' },
  retail:     { label: 'Retail shop',      noun: 'shop',       icon: 'bag',      product: 'item',      visit: 'visit the shop' },
  other:      { label: 'Local business',   noun: 'business',   icon: 'spark',    product: 'service',   visit: 'come and see us' }
};
export const BUSINESS_TYPES = TYPES;

function hash(str) { let h = 2166136261; for (const c of String(str)) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return Math.abs(h); }
function pick(list, seed, offset = 0) { return list[(seed + offset) % list.length]; }
function clean(s, fallback = '') { return (s ?? '').toString().trim() || fallback; }
function shortOffer(offer) { return clean(offer).replace(/\s+this\s+(week|weekend|friday|monday|tuesday|wednesday|thursday|saturday|sunday)\b/i, '').replace(/\.$/, ''); }
function offerDay(offer) { const m = clean(offer).match(/\b(monday|tuesday|wednesday|thursday|friday|saturday|sunday|weekend)\b/i); return m ? m[1][0].toUpperCase() + m[1].slice(1).toLowerCase() : null; }

const CHALLENGE_ACTIONS = {
  'Irregular posting':          { try: 'Establish a repeatable rhythm',       weekly: (b) => `Plan ${b.weeklyTarget || 3} posts` },
  'Not enough content ideas':   { try: 'Mix clear content pillars',           weekly: () => 'Offer · behind the scenes · question' },
  'Unsure what performs':       { try: 'Review evidence and run small tests', weekly: () => "Compare the next week's posts" },
  'Limited time and resources': { try: 'Batch content once a week',           weekly: () => 'One 30-minute planning session' }
};

export function buildStrategy(brief) {
  const b = brief || {};
  const t = TYPES[b.type] || TYPES.other;
  const name = clean(b.name, 'Your business');
  const audience = clean(b.audience, 'Local customers');
  const offer = clean(b.offer, 'A special offer this week');
  const goal = (b.goals && b.goals[0]) || 'Increase local visibility';
  const challenges = (b.challenges && b.challenges.length) ? b.challenges : ['Irregular posting', 'Not enough content ideas'];
  const n = Math.max(1, Math.min(7, parseInt(b.weeklyTarget || 3, 10)));
  const day = offerDay(offer);

  const pillars = [
    { type: 'Promotion',        plan: `Introduce ${day ? day + "'s " : ''}${shortOffer(offer).toLowerCase()}` },
    { type: 'Behind the scenes', plan: `Show how the ${t.noun} prepares a favourite ${t.product}` },
    { type: 'Engagement',        plan: `Ask followers a simple question about their favourite ${t.product}` },
    { type: 'Community',         plan: `Highlight a regular customer or a neighbourhood moment` },
    { type: 'Tip',               plan: `Share a quick tip related to your ${t.product}` },
    { type: 'Product spotlight', plan: `Spotlight one ${t.product} with a clear photo` },
    { type: 'Reminder',          plan: `Remind followers about the offer before it ends` }
  ];
  const daysFor = { 1: ['Wednesday'], 2: ['Tuesday', 'Friday'], 3: ['Monday', 'Wednesday', 'Friday'], 4: ['Monday', 'Wednesday', 'Friday', 'Saturday'],
    5: ['Monday', 'Tuesday', 'Wednesday', 'Friday', 'Saturday'], 6: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'],
    7: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'] }[n];

  return {
    priorities: { goal, audience, campaign: shortOffer(offer) },
    actions: challenges.map((c) => {
      const a = CHALLENGE_ACTIONS[c] || { try: 'Test one small change', weekly: () => 'Review results on Friday' };
      return { challenge: c, try: a.try, weekly: a.weekly(b) };
    }),
    weekPlan: daysFor.map((d, i) => ({ day: d, type: pillars[i].type, plan: pillars[i].plan })),
    campaign: { offer, objective: goal.replace(/^Increase /, '').replace(/^\w/, (c) => c.toUpperCase()), audience, voice: clean(b.voice, 'Warm, friendly, clear') },
    measures: ['Publishing consistency', 'Reach', 'Interactions'],
    summary: `${name}: ${n} posts per week on ${clean(b.channel, 'Instagram')}, focused on ${goal.toLowerCase()}.`
  };
}

export function buildContent(brief, campaign) {
  const b = brief || {}; const c = campaign || {};
  const t = TYPES[b.type] || TYPES.other;
  const name = clean(b.name, 'Your business');
  const offer = clean(c.offer || b.offer, 'A special offer this week');
  const tone = clean(c.tone || b.voice, 'Warm & friendly');
  const type = clean(c.contentType, 'Promotion');
  const seed = hash(name + offer + type + (c.variant || 0));
  const day = offerDay(offer);
  const short = shortOffer(offer);

  let headline, subline, caption;
  if (/behind/i.test(type)) {
    headline = pick(['Behind the counter', 'How we make it', 'A look inside'], seed);
    subline = `At ${name}`;
    caption = `${pick(['Ever wondered', 'Curious'], seed)} how we prepare your favourite ${t.product}? Here is a quick look behind the scenes at ${name}. ${pick(['Made fresh, every day.', 'Small details make the difference.'], seed, 1)}`;
  } else if (/engage|question/i.test(type)) {
    headline = pick(['Tag a friend', 'Your pick?', 'Tell us!'], seed);
    subline = `Who would you bring to ${name}?`;
    caption = `Quick question: who is your go-to ${t.noun} buddy? Tag them below and ${t.visit} together this week. 👇`;
  } else {
    headline = day ? `${day} treat` : pick(['This week only', 'A little treat', 'Just for you'], seed);
    subline = short;
    const opener = pick(day ? [`Your ${day} pick-me-up:`, `Make ${day} special:`] : ['Good news:', 'This week at ' + name + ':'], seed);
    caption = `${opener} ${short.charAt(0).toLowerCase() + short.slice(1)} at ${name}${day ? ' this ' + day : ''}. ${pick(['Bring a friend and ' + t.visit + '.', 'See you soon!', t.visit.charAt(0).toUpperCase() + t.visit.slice(1) + '.'], seed, 2)}`;
  }
  if (/professional|formal/i.test(tone)) caption = caption.replace(/ 👇/, '').replace(/!/g, '.');

  const tag = name.replace(/[^\p{L}\p{N}]/gu, '');
  const loc = clean(b.location).replace(/[^\p{L}\p{N}]/gu, '');
  const hashtags = [`#${tag}`, loc ? `#${loc}` : null, `#${t.noun.replace(/[^\p{L}]/gu, '')}`, '#local', '#supportlocal'].filter(Boolean);

  return {
    headline, subline, caption,
    hashtags,
    ideas: [
      `Post a short video of the ${t.product} being prepared`,
      `Share a story poll: which ${t.product} should be next week's special?`,
      `Repost a customer photo (with permission)`
    ],
    altText: `${headline} – ${subline}. Promotional image for ${name}.`,
    icon: t.icon
  };
}

export function buildRecommendations(insights) {
  const posts = (insights && insights.posts) || [];
  const best = posts.slice().sort((a, b) => b.interactions - a.interactions)[0];
  const recs = [];
  if (posts.length && posts.length < 12) recs.push({ priority: 'High', finding: 'Inconsistent activity', evidence: `${posts.length} posts in ${insights.periodDays || 28} days`, test: 'Plan 3 posts next week' });
  if (best) recs.push({ priority: 'Medium', finding: `${best.type} content led this sample`, evidence: `${best.id}: ${best.interactions} interactions`, test: `Test another ${best.type.toLowerCase()} post` });
  if (insights && insights.profile && (!insights.profile.hours || !insights.profile.contact)) recs.push({ priority: 'Medium', finding: 'Bio lacks visiting details', evidence: 'Hours and contact prompt missing', test: 'Add hours and one clear call to action' });
  return recs;
}
