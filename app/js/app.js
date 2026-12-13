import * as store from './store.js';
import { BUSINESS_TYPES, buildContent, buildRecommendations } from './generator.js';
import { generateStrategy, generateContent, notifyReview, modeLabel } from './api.js';
import { postSVG, downloadPNG } from './visual.js';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const root = document.getElementById('root');

// ---------------------------------------------------------------- icons
const I = {
  brief: '<path d="M7 3h7l5 5v13H7z"/><path d="M14 3v5h5M10 13h6M10 17h6"/>',
  strategy: '<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="4"/><circle cx="12" cy="12" r=".8" fill="currentColor"/>',
  studio: '<path d="M4 20l4-1 11-11-3-3L5 16z"/><path d="M14 6l3 3"/>',
  calendar: '<rect x="4" y="5" width="16" height="15" rx="2"/><path d="M4 10h16M9 3v4M15 3v4"/>',
  social: '<circle cx="6" cy="12" r="2.5"/><circle cx="18" cy="6" r="2.5"/><circle cx="18" cy="18" r="2.5"/><path d="M8.2 10.8l7.6-3.6M8.2 13.2l7.6 3.6"/>',
  insights: '<path d="M5 20V12M10 20V8M15 20v-6M20 20V5"/>',
  settings: '<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M4.2 4.2l2.1 2.1M17.7 17.7l2.1 2.1M2 12h3M19 12h3M4.2 19.8l2.1-2.1M17.7 6.3l2.1-2.1"/>',
  help: '<circle cx="12" cy="12" r="9"/><path d="M9.5 9.5a2.5 2.5 0 015 .5c0 2-2.5 2-2.5 4M12 17.5v.5"/>',
  bell: '<path d="M6 16V11a6 6 0 0112 0v5l2 2H4z"/><path d="M10 20a2 2 0 004 0"/>',
  search: '<circle cx="11" cy="11" r="6"/><path d="M20 20l-4.5-4.5"/>',
  check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
  clock: '<circle cx="12" cy="12" r="8"/><path d="M12 8v4.5l3 2"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5v.5"/>',
  sparkle: '<path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z"/><path d="M19 15l.7 2 2 .7-2 .7-.7 2-.7-2-2-.7 2-.7z"/>',
  chevL: '<path d="M15 5l-7 7 7 7"/>', chevR: '<path d="M9 5l7 7-7 7"/>',
  insta: '<rect x="4" y="4" width="16" height="16" rx="5"/><circle cx="12" cy="12" r="3.6"/><circle cx="17" cy="7" r=".9" fill="currentColor"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4 21c1-4.5 4.5-6 8-6s7 1.5 8 6"/>',
  download: '<path d="M12 4v11M7 10l5 5 5-5M5 20h14"/>', refresh: '<path d="M20 12a8 8 0 11-2.3-5.7M20 4v5h-5"/>',
  copy: '<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V5a1 1 0 00-1-1H5a1 1 0 00-1 1v10a1 1 0 001 1h3"/>',
  trash: '<path d="M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13"/>', arrow: '<path d="M5 12h14M13 6l6 6-6 6"/>',
  n8n: '<circle cx="5" cy="12" r="2.2"/><circle cx="12" cy="6" r="2.2"/><circle cx="12" cy="18" r="2.2"/><circle cx="19" cy="12" r="2.2"/><path d="M7 11l3-3.5M7 13l3 3.5M14 7l3 3.5M14 17l3-3.5"/>',
  menu: '<path d="M4 7h16M4 12h16M4 17h16"/>'
};
const icon = (n, cls = '') => `<svg class="ic ${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${I[n] || ''}</svg>`;
const LOGO = `<svg class="logo-pin" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2a7.5 7.5 0 00-7.5 7.5c0 5.4 7.5 12.5 7.5 12.5s7.5-7.1 7.5-12.5A7.5 7.5 0 0012 2z" fill="#1D5BF0"/><circle cx="12" cy="9.5" r="3" fill="#fff"/></svg>`;

const STATUS = {
  draft: ['Draft', 'st-draft'], needs_review: ['Needs review', 'st-review'], approved: ['Approved', 'st-approved'],
  proposed: ['Proposed', 'st-proposed'], ready: ['Ready', 'st-approved'], pending: ['Pending', 'st-review'], complete: ['Complete', 'st-approved'],
  skipped: ['Not configured', 'st-muted'], simulated: ['Simulated', 'st-draft'], missing: ['Missing', 'st-review'], high: ['High', 'st-high'], medium: ['Medium', 'st-review']
};
const pill = (k, label) => { const [l, c] = STATUS[k] || [label || k, 'st-muted']; return `<span class="pill ${c}">${k === 'complete' || k === 'approved' ? icon('check', 'ic-xs') : ''}${k === 'pending' ? icon('clock', 'ic-xs') : ''}${esc(label || l)}</span>`; };

// ---------------------------------------------------------------- toasts & modal
function toast(msg, kind = 'ok') {
  let box = $('#toasts'); if (!box) { box = document.createElement('div'); box.id = 'toasts'; document.body.appendChild(box); }
  const t = document.createElement('div'); t.className = `toast toast-${kind}`; t.innerHTML = `${icon(kind === 'ok' ? 'check' : 'info')}<span>${esc(msg)}</span>`;
  while (box.children.length >= 2) box.firstChild.remove();
  box.appendChild(t); setTimeout(() => t.classList.add('out'), 3200); setTimeout(() => t.remove(), 3600);
}
function modal(title, bodyHtml, actions = [{ label: 'Close', primary: true }]) {
  const m = document.createElement('div'); m.className = 'modal-wrap';
  m.innerHTML = `<div class="modal" role="dialog" aria-modal="true" aria-label="${esc(title)}"><h3>${esc(title)}</h3><div class="modal-body">${bodyHtml}</div>
    <div class="modal-actions">${actions.map((a, i) => `<button class="btn ${a.primary ? 'btn-primary' : ''}" data-i="${i}">${esc(a.label)}</button>`).join('')}</div></div>`;
  document.body.appendChild(m);
  const close = () => m.remove();
  m.addEventListener('click', (e) => { if (e.target === m) close(); const b = e.target.closest('[data-i]'); if (b) { const a = actions[+b.dataset.i]; close(); a.onClick && a.onClick(); } });
}

// ---------------------------------------------------------------- shell
const NAV = [['brief', 'Business brief', 'brief'], ['strategy', 'Strategy', 'strategy'], ['studio', 'Content studio', 'studio'], ['calendar', 'Calendar', 'calendar'], ['social', 'Social accounts', 'social'], ['insights', 'Insights', 'insights']];
function shell(active, crumbs, body) {
  const s = store.get();
  return `<div class="app">
  <aside class="sidebar" id="sidebar">
    <a class="brand" href="#/">${LOGO}<span>LocalBoost AI</span></a>
    <div class="ws-label">Workspace</div>
    <div class="ws-select" title="Workspace">${esc(s.brief.name || 'My business')}<svg class="ic ic-xs" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M6 9l6 6 6-6"/></svg></div>
    <nav>${NAV.map(([r, l, ic]) => `<a href="#/${r}" class="nav-item ${active === r || (active === 'recommendations' && r === 'insights') ? 'active' : ''}">${icon(ic)}<span>${l}</span></a>`).join('')}</nav>
    <div class="side-bottom">
      <a href="#/settings" class="nav-item ${active === 'settings' ? 'active' : ''}">${icon('settings')}<span>Settings</span></a>
      <a href="#/help" class="nav-item ${active === 'help' ? 'active' : ''}">${icon('help')}<span>Help</span></a>
      <div class="ws-card"><div class="avatar">D</div><div><b>Demo workspace</b><small>${esc(s.brief.name || '')}</small></div></div>
    </div>
  </aside>
  <div class="main">
    <header class="topbar">
      <button class="icon-btn menu-btn" id="menuBtn" aria-label="Open menu">${icon('menu')}</button>
      <div class="crumbs"><a href="#/brief">Workspace</a>${crumbs.map((c, i) => `<span>/</span>${i === crumbs.length - 1 ? `<b>${esc(c)}</b>` : `<a href="#/insights">${esc(c)}</a>`}`).join('')}</div>
      <div class="search">${icon('search')}<input placeholder="Search (⌘K)" aria-label="Search" id="globalSearch"></div>
      <button class="icon-btn" aria-label="Notifications" id="bellBtn">${icon('bell')}${s.automationLog && s.automationLog.length ? '<i class="dot"></i>' : ''}</button>
      <div class="avatar-top">${icon('user')}</div>
      <span class="ws-badge">Demo workspace</span>
    </header>
    <main class="content">${body}</main>
  </div></div>`;
}
const pageHead = (title, sub, actions = '') => `<div class="page-head"><div><h1>${esc(title)}</h1><p>${esc(sub)}</p></div><div class="head-actions">${actions}</div></div>`;

// ---------------------------------------------------------------- landing
function landing() {
  return `<div class="landing">
  <header class="l-nav"><a class="brand" href="#/">${LOGO}<span>LocalBoost AI</span></a>
    <nav><a href="#features">Features</a><a href="#how">How it works</a><a href="#pricing">Plans</a><a href="#team">Team</a></nav>
    <a class="btn btn-primary" href="#/brief">Open demo workspace</a></header>
  <section class="hero">
    <div class="hero-text">
      <span class="eyebrow">${icon('sparkle', 'ic-xs')} AI-powered social media assistant</span>
      <h1>Social media planning for small businesses, done in minutes.</h1>
      <p>LocalBoost AI turns your business details, audience and current offers into a practical weekly plan, on-brand images and captions — and keeps you in control with a simple review and approval step.</p>
      <div class="hero-cta"><a class="btn btn-primary btn-lg" href="#/brief">Try the demo workspace ${icon('arrow', 'ic-xs')}</a><a class="btn btn-lg" href="#how">See how it works</a></div>
      <small class="muted">Built for cafés, salons, barbershops, gyms, restaurants and local shops.</small>
    </div>
    <div class="hero-art">${postSVG({ businessName: 'Olive & Bean Café', headline: 'Friday treat', subline: '20% off iced lattes', colors: ['#1B5E3A', '#F7F3E8', '#8B5E3C'], icon: 'cup' }, 420)}
      <div class="float-card fc1">${icon('check', 'ic-xs')} Caption created</div><div class="float-card fc2">${icon('n8n', 'ic-xs')} Review notification sent</div></div>
  </section>
  <section id="features" class="l-sec"><h2>Everything a busy owner needs</h2>
    <div class="feat-grid">
      ${[['brief', 'Business brief', 'Describe your business, audience, brand voice, goals and current offer once.'],
         ['strategy', 'Practical strategy', 'Your challenges become a weekly posting rhythm with clear content pillars.'],
         ['studio', 'On-brand content', 'Generate captions and branded post images in your colours — then edit freely.'],
         ['calendar', 'Weekly calendar', 'See every draft in one place and know what needs your review.'],
         ['n8n', 'n8n automation', 'Drafts are organised and a review notification is sent automatically.'],
         ['insights', 'Insights & next steps', 'Account analysis turns evidence into suggestions to test next week.']]
        .map(([ic, t, d]) => `<div class="feat">${icon(ic)}<h3>${t}</h3><p>${d}</p></div>`).join('')}
    </div></section>
  <section id="how" class="l-sec alt"><h2>How it works</h2>
    <ol class="steps">${['Enter your business brief', 'Get a weekly strategy', 'Generate image + caption', 'Review and approve drafts', 'Publish manually on your account', 'Learn from insights and plan next week']
      .map((s, i) => `<li><span>${i + 1}</span>${s}</li>`).join('')}</ol>
    <p class="note">${icon('info', 'ic-xs')} LocalBoost AI never posts automatically. The owner reviews every draft and publishes it manually.</p></section>
  <section id="pricing" class="l-sec"><h2>Planned plans</h2>
    <div class="price-grid">
      <div class="price"><h3>Free</h3><div class="amt">₺0</div><ul><li>1 business</li><li>Limited monthly generations</li><li>Weekly calendar</li></ul></div>
      <div class="price best"><h3>Basic</h3><div class="amt">Planned</div><ul><li>More generations</li><li>Branded images</li><li>Review notifications</li></ul></div>
      <div class="price"><h3>Pro</h3><div class="amt">Planned</div><ul><li>Several businesses</li><li>Insights & recommendations</li><li>Priority support</li></ul></div>
    </div><p class="muted center">Prices will be tested with pilot businesses before they are finalised.</p></section>
  <section id="team" class="l-sec alt"><h2>The team</h2>
    <div class="team">${[['Abdulmuheymin', 'Computer Engineering', 'Key Resources & Activities · Workflow A'], ['Anwar', 'Computer Engineering', 'Key Partnerships · Workflow B'],
      ['Burak', 'Industrial Engineering', 'Customer Segments, Value Propositions & Relationships'], ['Semih', 'Industrial Engineering', 'Channels, Revenue Streams & Cost Structure']]
      .map(([n, d, r]) => `<div class="member"><div class="m-av">${n[0]}</div><b>${n}</b><small>${d}</small><p>${r}</p></div>`).join('')}</div></section>
  <footer class="l-foot"><span>${LOGO} LocalBoost AI</span><span>A student project prototype. Example data is used for demonstration.</span></footer>
</div>`;
}

// ---------------------------------------------------------------- business brief
const GOALS = ['Increase local visibility', 'Save planning time', 'Grow followers', 'Drive more in-store visits'];
const CHALLENGES = ['Irregular posting', 'Not enough content ideas', 'Unsure what performs', 'Limited time and resources'];
function pageBrief() {
  const b = store.get().brief;
  const opt = (v, cur) => `<option ${v === cur ? 'selected' : ''}>${esc(v)}</option>`;
  const html = shell('brief', ['Business brief'], `
  ${pageHead('Business brief', 'Describe your business, goals and current challenges.', `<button class="btn" id="saveBrief">Save changes</button><button class="btn btn-primary" id="genStrategy">${icon('sparkle', 'ic-xs')} Generate strategy</button>`)}
  <form id="briefForm" class="grid-brief" autocomplete="off">
    <div class="col">
      <section class="card"><h2>Business overview</h2>
        <div class="row2"><label>Business name *<input name="name" required value="${esc(b.name)}"></label>
          <label>Industry *<select name="type">${Object.entries(BUSINESS_TYPES).map(([k, t]) => `<option value="${k}" ${k === b.type ? 'selected' : ''}>${t.label}</option>`).join('')}</select></label></div>
        <label>Description *<textarea name="description" rows="3" required>${esc(b.description)}</textarea></label>
        <div class="row2"><label>Location *<input name="location" value="${esc(b.location)}"></label><label>Target audience *<input name="audience" value="${esc(b.audience)}"></label></div>
        <div class="row2"><label>Brand voice *<select name="voice">${['Warm, friendly, clear', 'Professional & concise', 'Playful & energetic', 'Calm & premium'].map((v) => opt(v, b.voice)).join('')}</select></label>
          <label>Current offer<input name="offer" value="${esc(b.offer)}" placeholder="e.g. 20% off iced lattes this Friday"></label></div>
      </section>
      <section class="card"><h2>Goals & challenges</h2>
        <div class="row2">
          <fieldset><legend>Selected goals *</legend>${GOALS.map((g) => `<label class="chk"><input type="checkbox" name="goals" value="${g}" ${b.goals.includes(g) ? 'checked' : ''}> ${g}</label>`).join('')}</fieldset>
          <fieldset><legend>Selected challenges *</legend>${CHALLENGES.map((g) => `<label class="chk"><input type="checkbox" name="challenges" value="${g}" ${b.challenges.includes(g) ? 'checked' : ''}> ${g}</label>`).join('')}</fieldset>
        </div><p class="hint">${icon('info', 'ic-xs')} These answers guide your starting plan.</p>
      </section>
    </div>
    <div class="col">
      <section class="card"><h2>Brand kit</h2>
        <div class="lbl">Brand colors</div>
        <div class="swatches">${['Primary', 'Light', 'Accent'].map((n, i) => `<label class="swatch"><input type="color" name="color${i}" value="${b.colors[i]}"><span><b>${b.colors[i].toUpperCase()}</b><small>${n}</small></span></label>`).join('')}</div>
        <div class="kit-preview" id="kitPreview">${postSVG({ businessName: b.name, headline: 'Your brand', subline: 'Preview', colors: b.colors, icon: (BUSINESS_TYPES[b.type] || BUSINESS_TYPES.other).icon }, 160)}</div>
      </section>
      <section class="card"><h2>Content preferences</h2>
        <div class="row2"><label>Language *<select name="language">${['English', 'Türkçe'].map((v) => opt(v, b.language)).join('')}</select></label>
          <label>Initial channel *<select name="channel">${['Instagram', 'Facebook', 'TikTok', 'LinkedIn'].map((v) => opt(v, b.channel)).join('')}</select></label></div>
        <label>Weekly planning target *<select name="weeklyTarget">${[1, 2, 3, 4, 5].map((n) => `<option value="${n}" ${+b.weeklyTarget === n ? 'selected' : ''}>${n} post${n > 1 ? 's' : ''}</option>`).join('')}</select></label>
        <p class="hint">${icon('info', 'ic-xs')} Owner review required before use.</p>
      </section>
    </div>
  </form>
  <div class="statusbar ok"><i class="dot-ok"></i><b>Brief ready</b><span>Generate a strategy based on these inputs.</span></div>`);
  return { html, mount() {
    const form = $('#briefForm');
    const read = () => {
      const fd = new FormData(form);
      return { ...store.get().brief, name: fd.get('name').trim(), type: fd.get('type'), description: fd.get('description').trim(), location: fd.get('location').trim(),
        audience: fd.get('audience').trim(), voice: fd.get('voice'), offer: fd.get('offer').trim(), goals: fd.getAll('goals'), challenges: fd.getAll('challenges'),
        colors: [fd.get('color0'), fd.get('color1'), fd.get('color2')], language: fd.get('language'), channel: fd.get('channel'), weeklyTarget: +fd.get('weeklyTarget') };
    };
    const valid = (b) => { if (!b.name || !b.description) { toast('Please fill in the business name and description.', 'warn'); return false; } if (!b.goals.length || !b.challenges.length) { toast('Select at least one goal and one challenge.', 'warn'); return false; } return true; };
    form.addEventListener('input', (e) => {
      if (e.target.type === 'color') { const s = e.target.nextElementSibling.querySelector('b'); s.textContent = e.target.value.toUpperCase(); }
      const b = read(); $('#kitPreview').innerHTML = postSVG({ businessName: b.name, headline: 'Your brand', subline: 'Preview', colors: b.colors, icon: (BUSINESS_TYPES[b.type] || BUSINESS_TYPES.other).icon }, 160);
    });
    $('#saveBrief').onclick = () => { const b = read(); if (!valid(b)) return; store.update((s) => { s.brief = b; }); toast('Business brief saved.'); render(); };
    $('#genStrategy').onclick = async (e) => {
      const b = read(); if (!valid(b)) return;
      const btn = e.currentTarget; btn.disabled = true; btn.innerHTML = '<span class="spin"></span> Generating…';
      const r = await generateStrategy(b);
      store.update((s) => { s.brief = b; s.strategy = r.strategy; s.strategyMode = r.mode; });
      toast(`Strategy ready · ${modeLabel(r.mode)}`); location.hash = '#/strategy';
    };
  } };
}

// ---------------------------------------------------------------- strategy
function pageStrategy() {
  const s = store.get(); const st = s.strategy; const b = s.brief;
  if (!st) return { html: shell('strategy', ['Strategy'], `${pageHead('Content strategy', 'A starting plan based on your business brief.')}<div class="empty card"><p>No strategy yet.</p><a class="btn btn-primary" href="#/brief">Complete the business brief</a></div>`) };
  const html = shell('strategy', ['Strategy'], `
  ${pageHead('Content strategy', 'A starting plan based on your business brief.', `<a class="btn" href="#/brief">Edit brief</a><button class="btn btn-primary" id="createCampaign">Create campaign</button>`)}
  <div class="tags"><span class="tag">${icon('brief', 'ic-xs')} ${esc(b.name)}</span><span class="tag">${icon('insta', 'ic-xs')} ${esc(b.channel)}</span><span class="tag">${esc(b.voice)}</span><span class="tag">${icon('calendar', 'ic-xs')} ${b.weeklyTarget} posts per week</span>${s.strategyMode ? `<span class="tag tag-mode">${icon('sparkle', 'ic-xs')} ${esc(modeLabel(s.strategyMode))}</span>` : ''}</div>
  <div class="grid-strat">
    <div class="col">
      <section class="card"><div class="card-head"><h2>Business priorities</h2><small class="muted">${icon('info', 'ic-xs')} Owner-provided brief</small></div>
        <div class="row3">${[['Goal', st.priorities.goal], ['Audience', st.priorities.audience], ['Campaign', st.priorities.campaign]].map(([l, v]) => `<div><div class="lbl">${l}</div><div class="field-ro">${esc(v)}</div></div>`).join('')}</div></section>
      <section class="card"><h2>Challenges → recommended actions</h2>
        <table class="tbl"><thead><tr><th>Challenge</th><th>What to try</th><th>Weekly action</th><th>Status</th></tr></thead>
        <tbody>${st.actions.map((a) => `<tr><td>${esc(a.challenge)}</td><td>${esc(a.try)}</td><td>${esc(a.weekly)}</td><td>${pill('proposed')}</td></tr>`).join('')}</tbody></table></section>
      <section class="card"><h2>This week's plan</h2>
        <table class="tbl"><thead><tr><th>Day</th><th>Content type</th><th>Plan</th><th></th></tr></thead>
        <tbody>${st.weekPlan.map((w, i) => `<tr><td><b>${esc(w.day)}</b></td><td><span class="ctype ct-${w.type.split(' ')[0].toLowerCase()}">${esc(w.type)}</span></td><td>${esc(w.plan)}</td>
          <td class="right"><button class="btn btn-sm" data-draft="${i}">Create draft</button></td></tr>`).join('')}</tbody></table></section>
    </div>
    <div class="col">
      <section class="card"><h2>Campaign brief</h2>${[['Offer', st.campaign.offer], ['Objective', st.campaign.objective], ['Audience', st.campaign.audience], ['Brand voice', st.campaign.voice]].map(([l, v]) => `<div class="lbl">${l}</div><div class="field-ro">${esc(v)}</div>`).join('')}</section>
      <section class="card"><h2>Success measures to review</h2>
        <div class="measure">${icon('calendar')}<div><b>Publishing consistency</b><small>Keep a steady posting rhythm (e.g. ${b.weeklyTarget} posts per week).</small></div></div>
        <div class="measure">${icon('insights')}<div><b>Reach</b><small>How many people the posts are shown to.</small></div></div>
        <div class="measure">${icon('user')}<div><b>Interactions</b><small>Engagement such as likes, comments and saves.</small></div></div>
        <p class="hint">${icon('info', 'ic-xs')} Recommendations to test, not guaranteed outcomes.</p></section>
    </div>
  </div>`);
  return { html, mount() {
    const go = (w, dayName) => {
      store.update((x) => { x.studio = { ...(x.studio || {}), contentType: w ? w.type : 'Promotion', offer: x.strategy.campaign.offer, dayName, content: null, editingId: null }; });
      location.hash = '#/studio';
    };
    $('#createCampaign').onclick = () => go(st.weekPlan[0], st.weekPlan[0].day);
    $$('[data-draft]').forEach((btn) => btn.onclick = () => { const w = st.weekPlan[+btn.dataset.draft]; go(w, w.day); });
  } };
}

// ---------------------------------------------------------------- content studio
const DAY_IDX = { Monday: 0, Tuesday: 1, Wednesday: 2, Thursday: 3, Friday: 4, Saturday: 5, Sunday: 6 };
function studioState() {
  const s = store.get();
  const b = s.brief;
  const st = s.studio || {};
  const mon = store.mondayOf(new Date());
  const def = {
    offer: st.offer || b.offer, channel: st.channel || b.channel, format: st.format || 'Square (1:1)', contentType: st.contentType || 'Promotion',
    audience: st.audience || b.audience, tone: st.tone || (b.voice.startsWith('Warm') ? 'Warm & friendly' : b.voice), direction: st.direction || '',
    date: st.date || (() => { const today = new Date(); today.setHours(0, 0, 0, 0); let d = store.addDays(mon, DAY_IDX[st.dayName] ?? 0); if (d < today) d = store.addDays(d, 7); return store.iso(d); })(), time: st.time || '09:00', content: st.content || null, mode: st.mode || null,
    editingId: st.editingId || null, checklist: st.checklist || [false, false, false], variant: st.variant || 0
  };
  return def;
}
function pageStudio() {
  const s = store.get(); const b = s.brief; const ss = studioState();
  const c = ss.content;
  const svg = c ? postSVG({ businessName: b.name, headline: c.headline, subline: c.subline, colors: b.colors, icon: c.icon || (BUSINESS_TYPES[b.type] || BUSINESS_TYPES.other).icon }, 440) : '';
  const opt = (arr, cur) => arr.map((v) => `<option ${v === cur ? 'selected' : ''}>${esc(v)}</option>`).join('');
  const step = (done, label, cur) => `<div class="pstep ${done ? 'done' : ''} ${cur ? 'cur' : ''}">${done ? `<i class="pc">${icon('check', 'ic-xs')}</i>` : '<i class="pc"></i>'}${label}</div>`;
  const html = shell('studio', ['Content studio'], `
  ${pageHead('Content studio', 'Create an image and caption from your campaign brief.', `<span class="pill st-muted">● ${ss.editingId ? 'Editing draft' : 'Draft'}</span><button class="btn" id="saveDraft" ${c ? '' : 'disabled'}>Save draft</button><button class="btn btn-primary" id="sendReview" ${c ? '' : 'disabled'}>Send for review</button>`)}
  <div class="grid-studio">
    <section class="card" id="settings">
      <label>Campaign *<input name="offer" value="${esc(ss.offer)}"></label>
      <div class="row2"><label>Channel *<select name="channel">${opt(['Instagram', 'Facebook', 'TikTok', 'LinkedIn'], ss.channel)}</select></label>
        <label>Format *<select name="format">${opt(['Square (1:1)', 'Story (9:16)', 'Portrait (4:5)'], ss.format)}</select></label></div>
      <label>Content type *<select name="contentType">${opt(['Promotion', 'Behind the scenes', 'Engagement'], ss.contentType)}</select></label>
      <label>Audience *<input name="audience" value="${esc(ss.audience)}"></label>
      <label>Tone *<select name="tone">${opt(['Warm & friendly', 'Professional & concise', 'Playful & energetic', 'Calm & premium'], ss.tone)}</select></label>
      <div class="lbl">Brand colors</div><div class="mini-sw">${b.colors.map((col) => `<span><i style="background:${col}"></i>${col.toUpperCase()}</span>`).join('')}</div>
      <label>Creative direction<textarea name="direction" rows="2" placeholder="e.g. An inviting iced latte, warm café light, clear Friday offer.">${esc(ss.direction)}</textarea></label>
      <div class="row2"><label>Planned date<input type="date" name="date" value="${ss.date}"></label><label>Time<input type="time" name="time" value="${ss.time}"></label></div>
      <button class="btn btn-primary btn-block" id="generate">${icon('sparkle', 'ic-xs')} ${c ? 'Generate again' : 'Generate content'}</button>
    </section>
    <section class="card preview-card"><div class="card-head"><h2>Image preview</h2>${ss.mode ? `<span class="badge-ai">${icon('sparkle', 'ic-xs')} ${esc(modeLabel(ss.mode))}</span>` : ''}</div>
      <div class="preview ${c ? '' : 'empty-prev'}" id="preview">${c ? svg : `<div class="ph">${icon('studio')}<p>Your branded image will appear here.</p></div>`}</div>
      <div class="row2"><button class="btn" id="regen" ${c ? '' : 'disabled'}>${icon('refresh', 'ic-xs')} Regenerate</button><button class="btn" id="dl" ${c ? '' : 'disabled'}>${icon('download', 'ic-xs')} Download image</button></div>
    </section>
    <div class="col">
      <section class="card"><h2>Caption editor</h2>
        <div class="caption-wrap"><textarea id="caption" rows="6" maxlength="2200" placeholder="Your caption will appear here." ${c ? '' : 'disabled'}>${esc(c ? c.caption : '')}</textarea><small id="count">${c ? c.caption.length : 0} / 2,200</small></div>
        ${c ? `<div class="chips">${(c.hashtags || []).map((h) => `<button class="chip" data-tag="${esc(h)}">${esc(h)}</button>`).join('')}</div>
        <details class="ideas"><summary>More ideas for this week</summary><ul>${(c.ideas || []).map((i) => `<li>${esc(i)}</li>`).join('')}</ul></details>` : ''}
      </section>
      <section class="card"><h2>Review checklist</h2>
        ${[['Offer details', `Includes the campaign details${ss.offer ? ` ("${ss.offer}")` : ''}.`], ['Brand voice', `${ss.tone}.`], ['Image suitability', 'On-brand, relevant to the offer and audience.']]
          .map(([t, d], i) => `<label class="check-row"><input type="checkbox" data-ck="${i}" ${ss.checklist[i] ? 'checked' : ''} ${c ? '' : 'disabled'}><div><b>${t}</b><small>${esc(d)}</small></div>${pill(ss.checklist[i] ? 'complete' : 'pending', ss.checklist[i] ? 'Checked' : 'Pending')}</label>`).join('')}
        <div class="warnbox">${icon('info', 'ic-xs')}<div><b>Owner review required</b><small>The owner will review this content before it can be published manually.</small></div></div>
      </section>
    </div>
  </div>
  <div class="progress">${step(true, 'Brief loaded')}${icon('arrow', 'ic-xs muted')}${step(!!c, 'Image created')}${icon('arrow', 'ic-xs muted')}${step(!!c, 'Caption created')}${icon('arrow', 'ic-xs muted')}${step(false, 'Awaiting review', !!c)}</div>`);

  return { html, mount() {
    const read = () => { const g = (n) => $(`#settings [name="${n}"]`).value; return { offer: g('offer'), channel: g('channel'), format: g('format'), contentType: g('contentType'), audience: g('audience'), tone: g('tone'), direction: g('direction'), date: g('date'), time: g('time') }; };
    const persist = (extra = {}) => store.update((x) => { x.studio = { ...studioState(), ...read(), ...extra }; });
    $('#settings').addEventListener('change', () => persist());
    const doGen = async (variant) => {
      const btn = $('#generate'); btn.disabled = true; btn.innerHTML = '<span class="spin"></span> Generating…';
      $('#preview').classList.add('loading');
      const campaign = { ...read(), variant };
      const r = await generateContent(store.get().brief, campaign);
      persist({ content: r.content, mode: r.mode, variant, checklist: [false, false, false] });
      toast(`Image and caption created · ${modeLabel(r.mode)}`); render();
    };
    $('#generate').onclick = () => doGen((studioState().variant || 0) + (studioState().content ? 1 : 0));
    const rg = $('#regen'); if (rg) rg.onclick = () => doGen((studioState().variant || 0) + 1);
    const dl = $('#dl'); if (dl) dl.onclick = () => { const st = studioState(); downloadPNG(postSVG({ businessName: b.name, headline: st.content.headline, subline: st.content.subline, colors: b.colors, icon: st.content.icon }), `${b.name.replace(/\W+/g, '-').toLowerCase()}-post.png`); };
    const cap = $('#caption');
    cap.addEventListener('input', () => { $('#count').textContent = `${cap.value.length} / 2,200`; const st = studioState(); if (st.content) persist({ content: { ...st.content, caption: cap.value } }); });
    $$('.chip').forEach((ch) => ch.onclick = () => { if (!cap.value.includes(ch.dataset.tag)) { cap.value = cap.value.trimEnd() + ' ' + ch.dataset.tag; cap.dispatchEvent(new Event('input')); } });
    $$('[data-ck]').forEach((ck) => ck.onchange = () => { const st = studioState(); const l = [...st.checklist]; l[+ck.dataset.ck] = ck.checked; persist({ checklist: l }); render(); });

    const saveAs = (status) => {
      const st = { ...studioState(), ...read() }; const c2 = st.content; if (!c2) return null;
      const titleMap = { Promotion: st.offer ? (st.offer.match(/\b(monday|tuesday|wednesday|thursday|friday|saturday|sunday)\b/i) ? `${st.offer.match(/\b(monday|tuesday|wednesday|thursday|friday|saturday|sunday)\b/i)[1].replace(/^\w/, (x) => x.toUpperCase())} offer` : 'Offer') : 'Offer', 'Behind the scenes': 'Behind the scenes', Engagement: 'Community question' };
      let draft;
      store.update((x) => {
        const base = { date: st.date, time: st.time, channel: st.channel, format: st.format, contentType: st.contentType, title: titleMap[st.contentType] || 'Post',
          headline: c2.headline, subline: c2.subline, caption: $('#caption').value, status, colors: x.brief.colors, icon: c2.icon, businessName: x.brief.name, mode: st.mode };
        const existing = st.editingId && x.drafts.find((d) => d.id === st.editingId);
        if (existing) { Object.assign(existing, base); existing.automation = { ...(existing.automation || {}), saved: true }; draft = existing; }
        else { draft = { id: store.uid(), createdAt: Date.now(), automation: { saved: true, notified: false }, ...base }; x.drafts.push(draft); }
        x.studio = { ...st, editingId: draft.id };
        x.calendarWeek = store.iso(store.mondayOf(new Date(st.date)));
        x.selectedDraft = draft.id;
      });
      return draft;
    };
    const sd = $('#saveDraft'); if (sd) sd.onclick = () => { if (saveAs('draft')) { toast('Draft saved to your calendar.'); render(); } };
    const sr = $('#sendReview'); if (sr) sr.onclick = async () => {
      const st = studioState();
      if (!st.checklist.every(Boolean)) {
        modal('Review checklist not complete', '<p>You can still send the draft for review. The owner will check the remaining items before approving.</p>',
          [{ label: 'Cancel' }, { label: 'Send anyway', primary: true, onClick: () => send() }]);
        return;
      }
      send();
    };
    async function send() {
      const d = saveAs('needs_review'); if (!d) return;
      sr.disabled = true; sr.innerHTML = '<span class="spin"></span> Sending…';
      const r = await notifyReview(d, store.get().brief.name);
      store.update((x) => {
        const dd = x.drafts.find((y) => y.id === d.id);
        dd.automation = { saved: true, notified: true, notifyMode: r.sent ? 'n8n' : (r.mode === 'demo' ? 'skipped' : 'simulated'), message: r.message, at: Date.now() };
        x.automationLog = [{ at: Date.now(), text: `Review requested: ${dd.title}`, mode: dd.automation.notifyMode }, ...(x.automationLog || [])].slice(0, 20);
        x.studio = null;
      });
      toast(r.sent ? 'Sent for review · n8n notification delivered' : 'Sent for review'); location.hash = '#/calendar';
    }
  } };
}

// ---------------------------------------------------------------- calendar
function pageCalendar() {
  const s = store.get();
  const week = s.calendarWeek ? new Date(s.calendarWeek + 'T00:00') : store.mondayOf(new Date());
  const days = [...Array(7)].map((_, i) => store.addDays(week, i));
  const filter = s.calendarFilter || 'all';
  const inWeek = s.drafts.filter((d) => d.date >= store.iso(days[0]) && d.date <= store.iso(days[6]) && (filter === 'all' || d.status === filter));
  const sel = s.drafts.find((d) => d.id === s.selectedDraft) || inWeek[0] || null;
  const fmt = (d, o) => d.toLocaleDateString('en-GB', o);
  const range = `${fmt(days[0], { month: 'short', day: 'numeric' })}–${fmt(days[6], { day: 'numeric' })}, ${days[6].getFullYear()}`;
  const card = (d) => `<button class="cal-card ${sel && sel.id === d.id ? 'sel' : ''}" data-id="${d.id}">
      <span class="cc-time">${icon('insta', 'ic-xs')} ${esc(d.time)}</span><b>${esc(d.title)}</b><small>${esc(d.caption.slice(0, 48))}…</small>
      <span class="cc-img">${postSVG({ businessName: d.businessName, headline: d.headline, subline: d.subline, colors: d.colors, icon: d.icon }, 120)}</span>${pill(d.status === 'draft' && d.proposed ? 'proposed' : d.status)}</button>`;
  const aut = sel ? sel.automation || {} : {};
  const notifyState = !sel || sel.status === 'draft' ? 'pending' : aut.notifyMode === 'n8n' ? 'complete' : aut.notifyMode === 'skipped' ? 'skipped' : aut.notified ? 'simulated' : 'pending';
  const html = shell('calendar', ['Calendar'], `
  ${pageHead('Content calendar', 'Plan the week and review drafts before using them.', `<a class="btn btn-primary" href="#/studio" id="newDraft">New draft</a>`)}
  <div class="cal-tools"><select id="view"><option>Week view</option></select>
    <button class="icon-btn bordered" id="prevW" aria-label="Previous week">${icon('chevL')}</button><span class="range">${range}</span><button class="icon-btn bordered" id="nextW" aria-label="Next week">${icon('chevR')}</button>
    <button class="btn btn-sm" id="today">This week</button>
    <select id="filter">${[['all', 'All statuses'], ['draft', 'Draft'], ['needs_review', 'Needs review'], ['approved', 'Approved']].map(([v, l]) => `<option value="${v}" ${filter === v ? 'selected' : ''}>${l}</option>`).join('')}</select></div>
  <div class="grid-cal">
    <div class="col">
      <section class="card cal">
        <div class="cal-grid">${days.map((d) => `<div class="cal-col ${store.iso(d) === store.iso(new Date()) ? 'today' : ''}"><div class="cal-day">${fmt(d, { weekday: 'short' })} ${d.getDate()}</div>
          <div class="cal-cell">${inWeek.filter((x) => x.date === store.iso(d)).sort((a, b) => a.time.localeCompare(b.time)).map(card).join('')}</div></div>`).join('')}</div>
        ${inWeek.length ? '' : '<p class="muted center pad">No drafts this week. Create one in the content studio.</p>'}
      </section>
      <section class="card"><h2>Automation</h2>
        <table class="tbl auto"><tbody>
          <tr><td>${icon('n8n')} n8n</td><td>Draft saved</td><td>${pill(sel && aut.saved ? 'complete' : 'pending')}</td></tr>
          <tr><td>${icon('n8n')} n8n</td><td>Review notification sent</td><td>${pill(notifyState)}</td></tr>
          <tr><td>${icon('user')} Owner</td><td>Review draft</td><td>${pill(sel && sel.status === 'approved' ? 'complete' : 'pending', sel && sel.status === 'approved' ? 'Approved' : 'Pending')}</td></tr>
        </tbody></table>
        <p class="hint">${icon('info', 'ic-xs')} Publish approved content manually.${notifyState === 'skipped' ? ' n8n is not connected yet — add N8N_WEBHOOK_URL in Netlify to send real notifications.' : ''}</p>
      </section>
    </div>
    <aside class="card detail">${sel ? `
      <h2>${esc(sel.title)}</h2>
      <dl class="meta"><div><dt>${icon('insta', 'ic-xs')} Channel</dt><dd>${esc(sel.channel)}</dd></div><div><dt>${icon('calendar', 'ic-xs')} Date</dt><dd>${new Date(sel.date + 'T00:00').toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' })}</dd></div>
        <div><dt>${icon('clock', 'ic-xs')} Planning time</dt><dd>${esc(sel.time)}</dd></div><div><dt>Status</dt><dd>${pill(sel.status)}</dd></div></dl>
      <div class="detail-img">${postSVG({ businessName: sel.businessName, headline: sel.headline, subline: sel.subline, colors: sel.colors, icon: sel.icon }, 360)}</div>
      <div class="lbl">Caption (preview)</div><div class="field-ro caption-ro">${esc(sel.caption)}</div>
      <div class="row2"><button class="btn" id="editDraft">Edit draft</button>${sel.status === 'approved' ? `<button class="btn" id="copyCap">${icon('copy', 'ic-xs')} Copy caption</button>` : `<button class="btn btn-primary" id="approve">Approve draft</button>`}</div>
      <div class="row2 tight"><button class="btn btn-ghost btn-sm" id="dlSel">${icon('download', 'ic-xs')} Image</button><button class="btn btn-ghost btn-sm danger" id="delDraft">${icon('trash', 'ic-xs')} Delete</button></div>
      <p class="hint">${icon('info', 'ic-xs')} Approval does not publish the post.</p>` : '<p class="muted">Select a draft to see its details.</p>'}
    </aside>
  </div>`);
  return { html, mount() {
    const setWeek = (d) => { store.update((x) => { x.calendarWeek = store.iso(d); x.selectedDraft = null; }); render(); };
    $('#prevW').onclick = () => setWeek(store.addDays(week, -7));
    $('#nextW').onclick = () => setWeek(store.addDays(week, 7));
    $('#today').onclick = () => setWeek(store.mondayOf(new Date()));
    $('#filter').onchange = (e) => { store.update((x) => { x.calendarFilter = e.target.value; }); render(); };
    $('#newDraft').onclick = () => store.update((x) => { x.studio = null; });
    $$('.cal-card').forEach((c) => c.onclick = () => { store.update((x) => { x.selectedDraft = c.dataset.id; }); render(); });
    if (!sel) return;
    $('#editDraft').onclick = () => {
      store.update((x) => { x.studio = { offer: x.brief.offer, channel: sel.channel, format: sel.format, contentType: sel.contentType, date: sel.date, time: sel.time, editingId: sel.id, mode: sel.mode,
        content: { headline: sel.headline, subline: sel.subline, caption: sel.caption, icon: sel.icon, hashtags: [], ideas: [] }, checklist: [false, false, false] }; });
      location.hash = '#/studio';
    };
    const ap = $('#approve'); if (ap) ap.onclick = () => { store.update((x) => { const d = x.drafts.find((y) => y.id === sel.id); d.status = 'approved'; d.approvedAt = Date.now(); x.automationLog = [{ at: Date.now(), text: `Approved: ${d.title}` }, ...(x.automationLog || [])].slice(0, 20); }); toast('Draft approved. Publish it manually on your account.'); render(); };
    const cp = $('#copyCap'); if (cp) cp.onclick = async () => { try { await navigator.clipboard.writeText(sel.caption); toast('Caption copied.'); } catch { toast('Copy failed — select the text manually.', 'warn'); } };
    $('#dlSel').onclick = () => downloadPNG(postSVG({ businessName: sel.businessName, headline: sel.headline, subline: sel.subline, colors: sel.colors, icon: sel.icon }), `${sel.title.replace(/\W+/g, '-').toLowerCase()}.png`);
    $('#delDraft').onclick = () => modal('Delete this draft?', `<p>"${esc(sel.title)}" will be removed from your calendar.</p>`, [{ label: 'Cancel' }, { label: 'Delete', primary: true, onClick: () => { store.update((x) => { x.drafts = x.drafts.filter((d) => d.id !== sel.id); x.selectedDraft = null; }); toast('Draft deleted.'); render(); } }]);
  } };
}

// ---------------------------------------------------------------- social accounts
function pageSocial() {
  const s = store.get();
  const html = shell('social', ['Social accounts'], `
  ${pageHead('Social accounts', 'Choose how to provide account data for analysis.')}
  <div class="grid-social">
    <section class="card"><div class="ig-head"><span class="ig-logo">${icon('insta')}</span><h2>Instagram</h2><span class="pill st-muted">Not connected</span></div>
      <p>Connect an eligible professional account to read available profile, post and insight data.</p>
      <button class="btn btn-primary" id="connectIg">Connect Instagram</button>
      <table class="tbl"><thead><tr><th>Permission</th><th>Purpose</th></tr></thead><tbody><tr><td><b>Profile & posts</b></td><td>Review the account and published content.</td></tr><tr><td><b>Available insights</b></td><td>Understand reach and interactions.</td></tr></tbody></table>
      <p class="hint">${icon('info', 'ic-xs')} Availability depends on account type and granted access.</p></section>
    <section class="card"><h2>Try the example workspace</h2><p class="muted">Preview the audit without connecting a real account.</p>
      <label>Account<select><option>${esc(s.brief.name)}</option></select></label>
      <label>Reporting period <span class="pill st-proposed right-pill">Sample data</span><select><option>Last 28 days</option></select></label>
      <button class="btn btn-outline btn-block" id="loadSample">${s.insightsLoaded ? 'Open sample insights' : 'Load sample data'}</button></section>
  </div>
  <section class="card"><h2>Data sources</h2><p class="muted">Inputs used for analysis and recommendations.</p>
    <div class="sources">
      <a href="#/brief" class="src">${icon('brief')}<div><b>Owner-provided business brief</b><small>${esc(s.brief.type === 'cafe' ? 'Café' : 'Business')} in ${esc(s.brief.location)}, target audience, brand voice, current offer and goals.</small></div>${pill('ready')}${icon('chevR', 'ic-xs muted')}</a>
      <a href="#/brief" class="src">${icon('studio')}<div><b>Brand assets</b><small>Brand colours, tone and visual references for content creation.</small></div><span class="pill st-proposed">3 colours</span>${icon('chevR', 'ic-xs muted')}</a>
      <div class="src">${icon('insta')}<div><b>Instagram connection</b><small>Connect to read profile, post and insight data for analysis.</small></div><span class="pill st-muted">● Not connected</span>${icon('chevR', 'ic-xs muted')}</div>
      <a href="#/insights" class="src">${icon('insights')}<div><b>Example insights</b><small>Use sample Instagram insights to explore the analysis and recommendations.</small></div><span class="pill st-proposed">Available as sample data</span>${icon('chevR', 'ic-xs muted')}</a>
    </div></section>`);
  return { html, mount() {
    $('#connectIg').onclick = () => modal('Instagram connection – planned', '<p>Connecting a real account is planned for a later version. It requires an Instagram professional account and approval of the Meta Graph API permissions listed on this page.</p><p>For this prototype, use the <b>sample data</b> to explore the account audit.</p>');
    $('#loadSample').onclick = () => { store.update((x) => { x.insightsLoaded = true; }); location.hash = '#/insights'; };
  } };
}

// ---------------------------------------------------------------- insights
function barChart(posts) {
  const W = 640, H = 280, pad = 40, max = 50, bw = 64, gap = (W - pad - 20 - posts.length * bw) / (posts.length);
  const best = posts.reduce((a, b) => (b.interactions > a.interactions ? b : a), posts[0]);
  let g = '';
  for (let v = 0; v <= max; v += 10) { const y = H - 30 - (v / max) * (H - 60); g += `<line x1="${pad}" x2="${W - 10}" y1="${y}" y2="${y}" stroke="#E6EBF2"/><text x="${pad - 10}" y="${y + 4}" text-anchor="end" class="ax">${v}</text>`; }
  posts.forEach((p, i) => {
    const x = pad + gap / 2 + i * (bw + gap); const h = (p.interactions / max) * (H - 60); const y = H - 30 - h; const isB = p === best;
    g += `<rect x="${x}" y="${y}" width="${bw}" height="${h}" rx="4" fill="${isB ? '#3B7BF6' : '#B9D0FB'}"><title>${p.id} · ${p.type}: ${p.interactions}</title></rect>
      <text x="${x + bw / 2}" y="${y - 8}" text-anchor="middle" class="val">${p.interactions}</text><text x="${x + bw / 2}" y="${H - 10}" text-anchor="middle" class="ax">${p.id}</text>`;
    if (isB) g += `<g transform="translate(${x + bw / 2} ${y - 52})"><rect x="-90" y="-16" width="180" height="30" rx="7" fill="#fff" stroke="#3B7BF6"/><text y="4" text-anchor="middle" class="tip">${p.type} · ${p.interactions}</text></g>`;
  });
  return `<svg viewBox="0 -60 ${W} ${H + 60}" class="chart" role="img" aria-label="Interactions by post">${g}</svg>`;
}
function pageInsights() {
  const s = store.get();
  if (!s.insightsLoaded) return { html: shell('insights', ['Insights'], `${pageHead('Account audit', 'Choose a data source to analyse account performance.')}<div class="empty card"><p>No account data loaded yet.</p><a class="btn btn-primary" href="#/social">Choose a data source</a></div>`) };
  const d = store.SAMPLE_INSIGHTS;
  const top = d.posts.slice().sort((a, b) => b.interactions - a.interactions);
  const rows = [top.find((p) => p.type === 'Promotion'), top[0], d.posts.slice().sort((a, b) => a.interactions - b.interactions)[0]];
  const obs = (p) => p === top[0] ? 'Highest in this sample.' : p.type === 'Promotion' ? 'Clear offer.' : 'Lower response in this sample.';
  const html = shell('insights', ['Insights'], `
  ${pageHead('Account audit', `${s.brief.name} · Example account`, `<span class="pill st-proposed">Sample data</span><span class="tag">${icon('calendar', 'ic-xs')} Last 28 days</span><a class="btn btn-primary" href="#/recommendations">View recommendations</a>`)}
  <section class="card stats"><div><small>Reporting period</small><b class="sm">last 28 days</b></div><div><small>Posts</small><b>${d.totals.posts}</b></div><div><small>Reach</small><b>${d.totals.reach.toLocaleString('en-US')}</b></div><div><small>Interactions</small><b>${d.totals.interactions}</b></div></section>
  <div class="grid-ins">
    <div class="col">
      <section class="card"><h2>Interactions by post</h2>${barChart(d.posts)}</section>
      <section class="card"><table class="tbl"><thead><tr><th>Post</th><th>Type</th><th>Interactions</th><th>Observation</th></tr></thead><tbody>
        ${rows.map((p) => `<tr class="${p === top[0] ? 'hl' : ''}"><td>${p.id}</td><td>${p.type}</td><td>${p.interactions}</td><td>${obs(p)}</td></tr>`).join('')}</tbody></table></section>
    </div>
    <section class="card"><h2>Profile review</h2><div class="lbl">Bio</div><div class="field-ro">${esc(d.profile.bio)}</div>
      <div class="rev">${icon('check', 'ok')}<span>Brand description present</span>${pill('complete')}</div>
      <div class="rev">${icon('info', 'warn')}<span>Visit/contact prompt</span>${pill('missing')}</div>
      <div class="rev">${icon('info', 'warn')}<span>Opening hours</span>${pill('missing')}</div>
      <h3>Action</h3><div class="infobox">${icon('info', 'ic-xs')} Add practical visiting details and a clear next step.</div></section>
  </div>
  <p class="hint">${icon('info', 'ic-xs')} Illustrative dataset. Recommendations depend on the data provided.</p>`);
  return { html };
}

// ---------------------------------------------------------------- recommendations
function pageRecs() {
  const s = store.get();
  if (!s.insightsLoaded) { location.hash = '#/insights'; return { html: '' }; }
  const recs = buildRecommendations(store.SAMPLE_INSIGHTS);
  const plan = [['Monday', 'Offer', 'Promotion', `${s.brief.offer ? s.brief.offer.replace(/\s*this\s+\w+$/i, '') : 'Weekly offer'} promotion`],
    ['Wednesday', 'Café story', 'Behind the scenes', `How a favourite ${(BUSINESS_TYPES[s.brief.type] || BUSINESS_TYPES.other).product} is prepared`], ['Friday', 'Question', 'Engagement', 'Invite a friend / ask a question']];
  const html = shell('recommendations', ['Insights', 'Recommendations'], `
  ${pageHead('Recommended next actions', 'Turn the example audit into a testable content plan.', `<a class="btn" href="#/insights">Back to audit</a><button class="btn btn-primary" id="nextPlan">Create next week's plan</button>`)}
  <section class="card bar"><span>${icon('brief', 'ic-xs')} <b>${esc(s.brief.name)}</b></span><span>${icon('strategy', 'ic-xs')} <b>Goal:</b> ${esc((s.brief.goals[0] || '').replace('Increase ', '').replace(/^\w/, (c) => c.toUpperCase()))}</span><span>${icon('calendar', 'ic-xs')} <b>Planning target:</b> ${s.brief.weeklyTarget} posts per week</span><span class="pill st-proposed">Sample data</span></section>
  <section class="card"><h2>Recommendations to test</h2><table class="tbl"><thead><tr><th></th><th>Priority</th><th>Finding</th><th>Evidence</th><th>Recommended test</th><th>Status</th></tr></thead><tbody>
    ${recs.map((r) => `<tr><td><input type="checkbox" aria-label="Select"></td><td>${pill(r.priority.toLowerCase(), r.priority)}</td><td>${esc(r.finding)}</td><td>${esc(r.evidence)}</td><td>${esc(r.test)}</td><td><span class="pill st-proposed">${icon('clock', 'ic-xs')} To review</span></td></tr>`).join('')}</tbody></table></section>
  <div class="grid-recs">
    <section class="card"><h2>Next-week draft plan</h2><table class="tbl"><thead><tr><th>Day</th><th>Content type</th><th>Topic / working idea</th><th>Status</th></tr></thead><tbody>
      ${plan.map(([d, l, , t]) => `<tr><td>${d}</td><td><span class="ctype ct-${l.split(' ')[0].toLowerCase()}">${l}</span></td><td>${esc(t)}</td><td>${pill('proposed')}</td></tr>`).join('')}</tbody></table></section>
    <section class="card"><h2>Review before applying</h2>
      ${[['Confirm business facts', `Hours, location (${s.brief.location}), and current offer (${s.brief.offer}).`], ['Check generated visuals', 'Review AI-created images for brand fit.'], ['Approve captions', `Ensure the tone is ${s.brief.voice.toLowerCase()} for ${s.brief.audience.toLowerCase()}.`]]
        .map(([t, d]) => `<label class="check-row"><input type="checkbox"><div><b>${t}</b><small>${esc(d)}</small></div></label>`).join('')}
      <p class="hint">${icon('info', 'ic-xs')} These are suggestions to test, not guaranteed results.</p></section>
  </div>
  <section class="card cycle"><b>Improvement cycle</b><a href="#/insights" class="cstep">${icon('brief', 'ic-xs')} Audit</a>${icon('arrow', 'ic-xs muted')}<span class="cstep cur">${icon('insights', 'ic-xs')} Recommendations</span>${icon('arrow', 'ic-xs muted')}<a href="#/calendar" class="cstep">${icon('calendar', 'ic-xs')} New draft plan</a></section>`);
  return { html, mount() {
    $('#nextPlan').onclick = async (e) => {
      const btn = e.currentTarget; btn.disabled = true; btn.innerHTML = '<span class="spin"></span> Creating…';
      const next = store.addDays(store.mondayOf(new Date()), 7); const b = store.get().brief;
      const made = [];
      for (const [day, label, type] of plan) {
        const r = await generateContent(b, { offer: b.offer, contentType: type, tone: b.voice, variant: 3 });
        made.push({ id: store.uid(), createdAt: Date.now(), date: store.iso(store.addDays(next, DAY_IDX[day])), time: day === 'Wednesday' ? '12:30' : '10:00', channel: b.channel, format: 'Square post (1:1)',
          contentType: type, title: label === 'Offer' ? 'Weekly offer' : label, headline: r.content.headline, subline: r.content.subline, caption: r.content.caption, status: 'draft', proposed: true,
          colors: b.colors, icon: r.content.icon, businessName: b.name, mode: r.mode, automation: { saved: true, notified: false } });
      }
      store.update((x) => { x.drafts.push(...made); x.calendarWeek = store.iso(next); x.selectedDraft = made[0].id; });
      toast("Next week's plan created as drafts."); location.hash = '#/calendar';
    };
  } };
}

// ---------------------------------------------------------------- settings & help
function pageSettings() {
  const html = shell('settings', ['Settings'], `
  ${pageHead('Settings', 'Connection status and demo data.')}
  <div class="grid-social">
    <section class="card"><h2>Connection status</h2><div id="health"><p class="muted"><span class="spin dark"></span> Checking the API…</p></div>
      <p class="hint">${icon('info', 'ic-xs')} AI and n8n keys are set as environment variables in Netlify, never in the website code.</p></section>
    <section class="card"><h2>Demo data</h2><p class="muted">All data in this prototype is stored in this browser only.</p>
      <button class="btn" id="resetDemo">Reset to example workspace</button></section>
  </div>`);
  return { html, async mount() {
    $('#resetDemo').onclick = () => modal('Reset demo data?', '<p>Your brief, drafts and settings in this browser will be replaced with the Olive & Bean Café example.</p>', [{ label: 'Cancel' }, { label: 'Reset', primary: true, onClick: () => { store.reset(); toast('Example workspace restored.'); location.hash = '#/brief'; render(); } }]);
    let h; try { const r = await fetch('/api/health'); h = r.ok ? await r.json() : null; } catch { h = null; }
    const row = (l, ok, txt) => `<div class="rev">${icon(ok ? 'check' : 'info', ok ? 'ok' : 'warn')}<span>${l}</span>${pill(ok ? 'complete' : 'skipped', txt)}</div>`;
    $('#health').innerHTML = h ? row('API (Netlify Functions)', true, 'Online') + row(`AI provider${h.model ? ' · ' + esc(h.model) : ''}`, h.ai, h.ai ? 'Configured' : 'Demo mode') + row('n8n webhook', h.n8n, h.n8n ? 'Configured' : 'Not configured')
      : row('API (Netlify Functions)', false, 'Not reachable') + '<p class="hint">The site works in browser demo mode. Deploy to Netlify (connected to GitHub) to enable the API.</p>';
  } };
}
function pageHelp() {
  return { html: shell('help', ['Help'], `${pageHead('Help', 'How to use LocalBoost AI.')}
  <section class="card"><ol class="help-list">
    <li><b>Business brief</b> – describe the business, audience, offer, goals and brand colours. Click <i>Generate strategy</i>.</li>
    <li><b>Strategy</b> – check the weekly plan. Click <i>Create campaign</i> or <i>Create draft</i> on a row.</li>
    <li><b>Content studio</b> – click <i>Generate content</i>, edit the caption, tick the review checklist and click <i>Send for review</i>.</li>
    <li><b>Calendar</b> – select a draft, then <i>Approve draft</i>. Copy the caption and download the image to publish it manually.</li>
    <li><b>Social accounts → Insights</b> – load the sample data to see the account audit and recommendations, then create next week's plan.</li>
  </ol></section>`) };
}

// ---------------------------------------------------------------- router
const ROUTES = { '': landing, brief: pageBrief, strategy: pageStrategy, studio: pageStudio, calendar: pageCalendar, social: pageSocial, insights: pageInsights, recommendations: pageRecs, settings: pageSettings, help: pageHelp };
function render() {
  const route = location.hash.replace(/^#\/?/, '').split('?')[0];
  if (route && !ROUTES[route] && document.getElementById(route)) return; // in-page anchors on the landing page
  const fn = ROUTES[route] || landing;
  const out = fn === landing ? { html: landing() } : fn();
  root.innerHTML = out.html;
  document.title = route ? `${(NAV.find((n) => n[0] === route) || [, route.replace(/^\w/, (c) => c.toUpperCase())])[1]} · LocalBoost AI` : 'LocalBoost AI – AI social media assistant for small businesses';
  const mb = $('#menuBtn'); if (mb) mb.onclick = () => $('#sidebar').classList.toggle('open');
  const bell = $('#bellBtn'); if (bell) bell.onclick = () => { const log = store.get().automationLog || []; modal('Notifications', log.length ? `<ul class="log">${log.map((l) => `<li>${esc(l.text)}<small>${new Date(l.at).toLocaleString('en-GB')}</small></li>`).join('')}</ul>` : '<p class="muted">No notifications yet.</p>'); };
  const gs = $('#globalSearch'); if (gs) gs.onkeydown = (e) => { if (e.key === 'Enter') { const q = gs.value.toLowerCase(); const d = store.get().drafts.find((x) => (x.title + x.caption).toLowerCase().includes(q)); if (d) { store.update((x) => { x.selectedDraft = d.id; x.calendarWeek = store.iso(store.mondayOf(new Date(d.date + 'T00:00'))); }); location.hash = '#/calendar'; render(); } else toast('No matching drafts.', 'warn'); } };
  window.scrollTo(0, 0);
  out.mount && out.mount();
}
store.load();
window.addEventListener('hashchange', render);
document.addEventListener('keydown', (e) => { if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') { const gs = $('#globalSearch'); if (gs) { e.preventDefault(); gs.focus(); } } });
render();
