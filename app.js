// S holds saved data, T holds UI state. A handles data-a clicks and F handles data-f forms.
(function () {
'use strict';
const KEY = 'lovas-v1';
const DAY = 86400000;
const app = document.getElementById('app');

/* ---------- helpers ---------- */
const pad = (n) => String(n).padStart(2, '0');
const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const keyOf = (d) => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
const parse = (k) => { const [y, m, d] = k.split('-').map(Number); return new Date(y, m - 1, d); };
const today = () => keyOf(new Date());
const addDays = (k, n) => { const d = parse(k); d.setDate(d.getDate() + n); return keyOf(d); };
const diffDays = (a, b) => Math.round((parse(b) - parse(a)) / DAY);
const nextDow = (dow) => { const d = new Date(); d.setDate(d.getDate() + ((dow - d.getDay() + 7) % 7 || 7)); return keyOf(d); };
const fmt = (k, o) => parse(k).toLocaleDateString('en-GB', o);
const fmtTime = (t) => { if (!t) return 'All day'; const [h, m] = t.split(':').map(Number); return (h % 12 || 12) + ':' + pad(m) + ' ' + (h < 12 ? 'am' : 'pm'); };
const clock = (ts) => new Date(ts).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' }).toLowerCase();
const uid = () => Math.random().toString(36).slice(2, 9);
const initial = (n) => (String(n || '?').trim()[0] || '?').toUpperCase();
const ORD = ['', 'First', 'Second', 'Third', 'Fourth', 'Fifth', 'Sixth', 'Seventh', 'Eighth', 'Ninth', 'Tenth'];

/* ---------- icons ---------- */
const I = {
  home: '<path d="M4 11l8-7 8 7v9a1 1 0 0 1-1 1h-4v-6h-6v6H5a1 1 0 0 1-1-1z"/>',
  chat: '<path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12z"/>',
  heart: '<path d="M12 20s-7-4.4-9-9a4.8 4.8 0 0 1 9-3 4.8 4.8 0 0 1 9 3c-2 4.6-9 9-9 9z"/>',
  cal: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>',
  us: '<circle cx="9" cy="8" r="3.5"/><path d="M3 20a6 6 0 0 1 12 0"/><circle cx="17" cy="9" r="2.5"/><path d="M15.5 14.5A5 5 0 0 1 21 19"/>',
  phone: '<path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2"/>',
  video: '<rect x="3" y="6" width="13" height="12" rx="2"/><path d="M16 10l5-3v10l-5-3z"/>',
  bell: '<path d="M6 8a6 6 0 0 1 12 0c0 7 3 8 3 8H3s3-1 3-8"/><path d="M10 20a2 2 0 0 0 4 0"/>',
  gear: '<circle cx="12" cy="12" r="3"/><path d="M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3M5.3 5.3l2.1 2.1M16.6 16.6l2.1 2.1M5.3 18.7l2.1-2.1M16.6 7.4l2.1-2.1"/>',
  lock: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>',
  close: '<path d="M6 6l12 12M18 6L6 18"/>',
  check: '<path d="M5 12l4 4 10-10"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  right: '<path d="M9 6l6 6-6 6"/>',
  left: '<path d="M15 6l-6 6 6 6"/>',
  send: '<path d="M5 12h14M13 6l6 6-6 6"/>',
  music: '<path d="M9 18V5l11-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="17" cy="16" r="3"/>',
  next: '<path d="M6 5l9 7-9 7z"/><path d="M18 5v14"/>',
  mic: '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/>',
  speaker: '<path d="M4 9v6h4l5 4V5L8 9z"/><path d="M16.5 8.5a5 5 0 0 1 0 7M19 6a8.5 8.5 0 0 1 0 12"/>',
  trash: '<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/>',
  pin: '<path d="M12 21s-7-6.2-7-11.5a7 7 0 0 1 14 0C19 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/>',
  flame: '<path d="M12 21c4 0 7-2.7 7-6.5 0-3.5-3-6-4-9.5-2 1.5-3 3.5-3 5.5-1-1-1.5-2-1.5-3C7 9.5 5 12 5 14.5 5 18.3 8 21 12 21z"/>',
  gift: '<rect x="3" y="8" width="18" height="4" rx="1"/><path d="M5 12v9h14v-9M12 8v13M12 8S10 3 7.5 4.5 9 8 12 8zm0 0s2-5 4.5-3.5S15 8 12 8z"/>',
  list: '<path d="M9 6h11M9 12h11M9 18h11"/><path d="M4 6l1 1 2-2M4 12l1 1 2-2M4 18h3"/>',
  talk: '<path d="M4 5h16v11H9l-5 4z"/><path d="M12 13s-3-1.8-3-3.6a1.6 1.6 0 0 1 3-.8 1.6 1.6 0 0 1 3 .8c0 1.8-3 3.6-3 3.6z"/>',
  faceid: '<path d="M4 8V6a2 2 0 0 1 2-2h2M16 4h2a2 2 0 0 1 2 2v2M20 16v2a2 2 0 0 1-2 2h-2M8 20H6a2 2 0 0 1-2-2v-2"/><path d="M9 9v1M15 9v1M12 9v4h-1M9 15.5a4 4 0 0 0 6 0"/>',
  Food: '<path d="M7 3v8a2 2 0 0 0 4 0V3M9 11v10M17 21V3c-2 1-3 4-3 7h3"/>',
  Creative: '<path d="M12 3a9 9 0 1 0 0 18c1.5 0 2-1 2-2s-1-1.5-1-2.5 1-1.5 2-1.5h2a4 4 0 0 0 4-4c0-4.4-4-8-9-8z"/><circle cx="7.5" cy="11" r="1"/><circle cx="10" cy="7" r="1"/><circle cx="15" cy="7" r="1"/>',
  Active: '<circle cx="12" cy="12" r="9"/><circle cx="10" cy="8.5" r="1"/><circle cx="14" cy="8.5" r="1"/><circle cx="12" cy="11.5" r="1"/>',
  Chill: '<path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z"/>',
  Happy: '<circle cx="12" cy="12" r="9"/><path d="M8.5 14a4 4 0 0 0 7 0M9 9.5h.01M15 9.5h.01"/>',
  Loved: '<path d="M12 20s-7-4.4-9-9a4.8 4.8 0 0 1 9-3 4.8 4.8 0 0 1 9 3c-2 4.6-9 9-9 9z"/>',
  Calm: '<circle cx="12" cy="12" r="9"/><path d="M9 15h6M8 10.5c.6-.6 1.4-.6 2 0M14 10.5c.6-.6 1.4-.6 2 0"/>',
  Tired: '<circle cx="12" cy="12" r="9"/><path d="M8 10h2.5M13.5 10H16"/><circle cx="12" cy="15.5" r="1.3"/>',
  Stressed: '<circle cx="12" cy="12" r="9"/><path d="M8.5 16a4 4 0 0 1 7 0M8 9l2 1M16 9l-2 1"/>'
};
const ic = (n, s = 20, style = '') => `<svg class="i" width="${s}" height="${s}" viewBox="0 0 24 24" aria-hidden="true"${style ? ` style="${style}"` : ''}>${I[n]}</svg>`;
const icFill = (path, s = 20, style = '') => `<svg width="${s}" height="${s}" viewBox="0 0 24 24" aria-hidden="true" style="fill:currentColor;${style}">${path}</svg>`;
const PLAY = '<path d="M7 5v14l12-7z"/>', PAUSE = '<rect x="6" y="5" width="4" height="14" rx="1"/><rect x="14" y="5" width="4" height="14" rx="1"/>';

/* ---------- content ---------- */
const MOODS = ['Happy', 'Loved', 'Calm', 'Tired', 'Stressed'];
const MOOD_NOTES = { Happy: 'Just got some good news', Loved: 'Can’t stop thinking about you', Calm: 'Relaxing at home', Tired: 'Long week. Need sleep', Stressed: 'Long day at work' };
const IDEAS = [
  { id: 1, cat: 'Creative', title: 'Sip and paint', desc: 'Paint each other’s portrait, drink in hand.', meta: '₦₦ · Lekki · 3 hrs' },
  { id: 2, cat: 'Active', title: 'Bowling night', desc: 'Best of three. Loser plans the next date.', meta: '₦₦ · Ikeja · 2 hrs' },
  { id: 3, cat: 'Food', title: 'Rooftop dinner', desc: 'Candles, city lights and no phones.', meta: '₦₦₦ · Ikoyi · Evening' },
  { id: 4, cat: 'Chill', title: 'Beach picnic', desc: 'A blanket, suya and the sunset.', meta: '₦ · Lekki coast' },
  { id: 5, cat: 'Active', title: 'Karaoke duet', desc: 'Pick your song. Sing it badly, together.', meta: '₦₦ · Victoria Island' },
  { id: 6, cat: 'Food', title: 'Cooking class', desc: 'Learn a new dish, then eat what you made.', meta: '₦₦ · Yaba · 3 hrs' },
  { id: 7, cat: 'Chill', title: 'Cinema date', desc: 'Late show, shared popcorn.', meta: '₦ · Any cinema' },
  { id: 8, cat: 'Creative', title: 'Pottery workshop', desc: 'Make a mug for each other.', meta: '₦₦ · Lekki · 2 hrs' },
  { id: 9, cat: 'Chill', title: 'Spa day for two', desc: 'Massages, quiet and a long lunch after.', meta: '₦₦₦ · Half day' },
  { id: 10, cat: 'Chill', title: 'Game night in', desc: 'Cards, Ludo, takeout and a forfeit.', meta: 'Free · At home' }
];
const TINT = { Food: ['rgba(255,163,120,.24)', '#903E16'], Creative: ['rgba(200,150,255,.24)', '#7738A1'], Active: ['rgba(120,180,255,.24)', '#255992'], Chill: ['rgba(130,220,170,.22)', '#246143'] };
const QUESTIONS = [
  ['What made you smile about me this week?', 'When you sent me a voice note just to say good morning.'],
  ['What’s one date you’d love us to repeat?', 'The beach picnic. Sunset, suya and you.'],
  ['What small thing do I do that makes you feel loved?', 'You always save me the last piece.'],
  ['Where should our next trip be?', 'Calabar for Christmas. Let’s finally do it.'],
  ['What song reminds you of us?', 'Essence. Every single time.'],
  ['What’s your favourite memory from our first month?', 'Getting lost in Lekki and not even caring.'],
  ['What should we try together this year?', 'A cooking class. You promised.'],
  ['When did you first know you liked me?', 'When you laughed at my terrible joke.'],
  ['What does a perfect Sunday with me look like?', 'Jollof, a movie and no alarms.'],
  ['What’s something you’ve never told me?', 'I still keep the first note you wrote me.']
];
const REPLIES = ['Aww, you always know what to say', 'Can’t wait to see you', 'Love you more', 'Okay, call me in 10 minutes', 'You just made my night', 'Stop, you’re making me blush'];

function seed() {
  const t = today(), now = Date.now();
  return {
    v: 1, me: 'Ayo', partner: 'Tolu', since: '2024-01-14',
    lastDate: { date: addDays(t, -66), place: 'Dinner at Terra Kulture' },
    freq: 14, myMood: 'Happy', partnerMood: { mood: 'Stressed', note: 'Long day at work', at: now - 12 * 60000 },
    notify: true, lock: false,
    events: [
      { id: uid(), date: nextDow(5), time: '19:30', title: 'Movie night', by: 'me', kind: 'date' },
      { id: uid(), date: nextDow(0), time: '14:00', title: 'Jollof Sunday (your promise)', by: 'partner', kind: 'plan' },
      { id: uid(), date: addDays(t, 12), time: '18:00', title: 'Dinner with Tolu’s family', by: 'partner', kind: 'plan' },
      { id: uid(), date: addDays(t, 18), time: '', title: 'Tolu’s birthday', by: 'partner', kind: 'plan' },
      { id: uid(), date: addDays(t, -66), time: '19:00', title: 'Dinner at Terra Kulture', by: 'both', kind: 'date' }
    ],
    reminders: [
      { id: uid(), title: 'Tolu’s birthday', sub: fmt(addDays(t, 18), { weekday: 'short', day: 'numeric', month: 'short' }) + ' · remind me a week before', on: true },
      { id: uid(), title: 'Anniversary', sub: 'Remind me 3 days before', on: true },
      { id: uid(), title: 'Jollof Sunday', sub: 'Your promise · Sunday at 11:00 am', on: true },
      { id: uid(), title: 'Buy the gold hoops', sub: 'Gift idea she saved last week', on: false }
    ],
    msgs: [
      { id: uid(), from: 'partner', text: 'Long day at work. My head is spinning', at: now - 20 * 60000 },
      { id: uid(), from: 'sys', text: 'Tolu changed their mood to Stressed', at: now - 12 * 60000 },
      { id: uid(), from: 'me', text: 'Sorry love. Want me to call you when you get home?', at: now - 11 * 60000 },
      { id: uid(), from: 'partner', text: 'Yes please. I just need to hear your voice', at: now - 10 * 60000 },
      { id: uid(), from: 'me', text: 'Okay. And Friday is still movie night, I’ve booked our seats', at: now - 8 * 60000 },
      { id: uid(), from: 'partner', text: 'You’re the best', at: now - 7 * 60000 }
    ],
    playlist: [
      { t: 'Essence', a: 'Wizkid ft. Tems', by: 'partner' },
      { t: 'Love Nwantiti', a: 'CKay', by: 'me' },
      { t: 'Fall', a: 'Davido', by: 'partner' },
      { t: 'Peru', a: 'Fireboy DML', by: 'me' }
    ],
    track: 0, answers: {}, ri: 0, streak: 23
  };
}
function load() {
  try { const s = JSON.parse(localStorage.getItem(KEY)); if (s && s.v === 1) return s; } catch (e) { /* storage unavailable */ }
  return seed();
}
let S = load();
let saveFailed = false;
function save() {
  try {
    localStorage.setItem(KEY, JSON.stringify(S));
    saveFailed = false;
  } catch {
    saveFailed = true;
    toast('Changes unsaved. Check browser storage.');
  }
}

/* transient UI state */
const initialUI = () => ({
  tab: (location.hash || '#home').slice(1), sel: today(), month: { y: new Date().getFullYear(), m: new Date().getMonth() }, filter: 'All',
  playing: false, prog: 0, call: null, callAt: 0, muted: false, speaker: false,
  sheet: null, alert: false, typing: false, unlocked: !S.lock, scanning: false, toast: '', draft: '', answerDraft: ''
});
const T = initialUI();
if (!['home', 'chat', 'dates', 'calendar', 'us'].includes(T.tab)) T.tab = 'home';


/* ---------- derived ---------- */
const who = (by) => by === 'me' ? S.me : by === 'partner' ? S.partner : 'Both of you';
function anniversary() {
  const s = parse(S.since), now = new Date(), t = today();
  const md = '-' + pad(s.getMonth() + 1) + '-' + pad(s.getDate());
  let y = now.getFullYear();
  if (y + md < t) y++;
  if (y <= s.getFullYear()) y = s.getFullYear() + 1;
  const k = y + md;
  const n = y - s.getFullYear();
  const prev = (y - 1) + '-' + pad(s.getMonth() + 1) + '-' + pad(s.getDate());
  return { key: k, n, name: (ORD[n] || n + 'th') + ' anniversary', isToday: k === t, start: parse(prev).getTime(), end: parse(k).getTime() };
}
const sortedEvents = () => S.events.slice().sort((a, b) => (a.date + (a.time || '00:00')).localeCompare(b.date + (b.time || '00:00')));
function upcoming() {
  const now = new Date(), date = keyOf(now);
  const time = pad(now.getHours()) + ':' + pad(now.getMinutes());
  return sortedEvents().filter(e => !e.completed &&
    (e.date > date || (e.date === date && (!e.time || e.time >= time))));
}
const eventsOn = (k) => sortedEvents().filter((e) => e.date === k);
const qIndex = () => { const d = new Date(); const start = new Date(d.getFullYear(), 0, 0); return Math.floor((d - start) / DAY) % QUESTIONS.length; };

/* ---------- pieces ---------- */
function navBar() {
  const tabs = [['home', 'Home', 'home'], ['chat', 'Chat', 'chat'], ['dates', 'Dates', 'heart'], ['calendar', 'Calendar', 'cal'], ['us', 'Us', 'us']];
  return `<nav class="nav g" aria-label="Main">${tabs.map(([id, label, icon]) => `<button data-a="go" data-t="${id}"${T.tab === id ? ' aria-current="page"' : ''}>${ic(icon, 21)}${label}</button>`).join('')}</nav>`;
}
const sw = (on, action, label, extra = '') => `<button class="switch" role="switch" aria-checked="${on}" aria-label="${esc(label)}" data-a="${action}"${extra}><span></span></button>`;

/* ---------- screens ---------- */
function home() {
  const a = anniversary(), since = Math.max(0, diffDays(S.lastDate.date, today()));
  const together = Math.max(0, diffDays(S.since, today()));
  const tr = S.playlist[S.track] || { t: 'No songs yet', a: 'Add one in Us', by: 'me' };
  const nx = upcoming()[0];
  const pm = S.partnerMood;
  const mins = Math.max(1, Math.round((Date.now() - pm.at) / 60000));
  const ago = mins < 60 ? mins + 'm' : mins < 1440 ? Math.round(mins / 60) + 'h' : Math.round(mins / 1440) + 'd';
  return `<main class="screen" data-scroll="home">
  <header class="row between">
    <div class="row"><div class="brand">Lovas</div><span class="lbl">Demo</span></div>
    <div class="row" style="gap:8px">
      <button class="g icon-btn" data-a="sheet" data-s="settings" aria-label="Settings">${ic('gear')}</button>
      <button class="g icon-btn" data-a="showAlert" aria-label="Notifications">${ic('bell')}<span style="position:absolute;top:10px;right:11px;width:8px;height:8px;border-radius:4px;background:var(--accent)"></span></button>
    </div>
  </header>
  <section class="profile row" aria-label="You two">
    <button class="pair" data-a="go" data-t="us" aria-label="Open Us">
      <span class="avatar av-me">${esc(initial(S.me))}</span>
      <span class="avatar av-p">${esc(initial(S.partner))}</span>
    </button>
    <div class="grow"><h1>${esc(S.me)} &amp; ${esc(S.partner)}</h1>
    <div class="sub">${(together + 1).toLocaleString('en-US')} days together</div></div>
    <button class="love" data-a="love" aria-label="Send love"><span data-heart>${icFill(I.heart, 22)}</span></button>
  </section>
  <section class="hero" aria-label="Anniversary countdown">
    <div class="hero-title">${a.isToday ? 'Happy ' + esc(a.name.toLowerCase()) : esc(a.name)}</div>
    <div class="hero-date">${fmt(a.key, { weekday:'long', day:'numeric', month:'long', year:'numeric' })}</div>
    <div class="clock">${[['d','Days'],['h','Hours'],['m','Minutes'],['s','Seconds']].map(([k,l]) => `<div><strong data-cd="${k}">--</strong>${l}</div>`).join('')}</div>
    <div class="bar"><div data-yearbar></div></div>
  </section>
  <section class="connect" aria-label="Connect">
    <button data-a="go" data-t="chat">${ic('chat')}Message</button>
    <button data-a="call" data-k="voice">${ic('phone')}Call</button>
    <button data-a="call" data-k="video">${ic('video')}Video</button>
    <button data-a="go" data-t="calendar">${ic('cal')}Plan</button>
  </section>
  <h2>At a glance</h2>
  <section class="grid2">
    <button class="g widget" style="min-height:146px" data-a="go" data-t="dates">
      <div class="lbl row" style="gap:6px">${ic('cal', 14)}Last date</div>
      <div class="row" style="gap:6px;align-items:baseline"><span class="num" style="font-size:40px">${since}</span><span class="sub">${since === 1 ? 'day ago' : 'days ago'}</span></div>
      <div class="col" style="gap:3px"><div class="small" style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:100%">${esc(S.lastDate.place)}</div><div style="font-size:13px;font-weight:700;color:var(--accent)">${since > S.freq ? 'Time for a date' : 'Plan the next one'}</div></div>
    </button>
    <button class="g widget" style="min-height:146px" data-a="go" data-t="us">
      <div class="lbl row" style="gap:6px"><span style="width:7px;height:7px;border-radius:4px;background:var(--accent)"></span>${esc(S.partner)}’s mood</div>
      <div class="row" style="gap:8px"><span style="width:40px;height:40px;border-radius:20px;background:rgba(255,143,174,.22);color:var(--accent);display:flex;align-items:center;justify-content:center">${ic(pm.mood, 24)}</span><span style="font-weight:700;font-size:18px">${esc(pm.mood)}</span></div>
      <div class="col" style="gap:3px"><div class="small">${esc(pm.note)} · ${ago}</div><div class="small">You: <b>${esc(S.myMood)}</b></div></div>
    </button>
  </section>
  <section class="g row" style="border-radius:20px;padding:12px" aria-label="Our playlist">
    <button data-a="sheet" data-s="playlist" aria-label="Open our playlist" style="width:60px;height:60px;border-radius:14px;background:#3A0F2E;position:relative;overflow:hidden;flex-shrink:0;display:flex;align-items:center;justify-content:center">
      <span style="position:absolute;width:46px;height:46px;border-radius:23px;background:var(--rose);left:2px;top:4px"></span><span style="position:absolute;width:36px;height:36px;border-radius:18px;background:var(--gold);right:2px;bottom:2px;opacity:.9"></span><span style="position:relative">${ic('music')}</span>
    </button>
    <div class="grow col" style="gap:3px">
      <div class="lbl" style="font-size:10.5px">Our playlist</div>
      <div style="font-size:15px;font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${esc(tr.t)}</div>
      <div class="small" style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${esc(tr.a)} · added by ${esc(who(tr.by))}</div>
      <div class="bar" style="height:3px;margin-top:3px"><div data-prog style="width:${T.prog}%"></div></div>
    </div>
    <button data-a="play" aria-label="${T.playing ? 'Pause' : 'Play'}" style="width:44px;height:44px;border-radius:22px;background:#fff;color:var(--plum);display:flex;align-items:center;justify-content:center;flex-shrink:0">${icFill(T.playing ? PAUSE : PLAY, 18, T.playing ? '' : 'margin-left:2px')}</button>
    <button class="g icon-btn" data-a="nextTrack" aria-label="Next song">${ic('next', 18)}</button>
  </section>
  ${nx ? `<button class="g row" style="border-radius:16px;padding:12px 14px;text-align:left;width:100%" data-a="openDay" data-d="${nx.date}">
    <div style="width:42px;text-align:center;flex-shrink:0"><div class="lbl" style="font-size:10px">${fmt(nx.date, { weekday: 'short' })}</div><div class="num" style="font-size:24px">${parse(nx.date).getDate()}</div></div>
    <div class="grow col" style="gap:2px"><div class="small" style="font-size:11.5px">${nx.date === today() ? 'Today' : 'Next up'}</div><div style="font-size:14.5px;font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${esc(nx.title)} · ${fmtTime(nx.time)}</div></div>
    ${ic('right', 20, 'opacity:.7')}
  </button>` : ''}
</main>`;
}

function chat() {
  let lastDay = '';
  const dayLabel = (k) => k === today() ? 'Today' : k === addDays(today(), -1) ? 'Yesterday' : fmt(k, { weekday: 'short', day: 'numeric', month: 'short' });
  const list = S.msgs.map((m) => {
    const dk = keyOf(new Date(m.at)); const sep = dk !== lastDay ? `<div class="sys" style="background:none;color:var(--muted)">${dayLabel(dk)}</div>` : ''; lastDay = dk;
    if (m.from === 'sys') return sep + `<div class="sys">${esc(m.text)}</div>`;
    const me = m.from === 'me';
    return sep + `<div class="bub-wrap" style="align-self:${me ? 'flex-end;align-items:flex-end' : 'flex-start;align-items:flex-start'}"><div class="bub ${me ? 'me' : 'them'}">${esc(m.text)}</div><div style="font-size:11px;color:var(--muted);padding:0 6px">${clock(m.at)}</div></div>`;
  }).join('');
  const quick = ['Sending you a hug', 'Thinking of you', 'Call you after work?', 'Date night this weekend?'];
  return `<main class="chat">
  <header class="g row" style="border-radius:20px;padding:10px 10px 10px 12px">
    <div style="position:relative;flex-shrink:0"><div class="avatar av-p" style="width:44px;height:44px;font-size:20px">${esc(initial(S.partner))}</div><span style="position:absolute;right:0;bottom:0;width:12px;height:12px;border-radius:6px;background:#6EE7A0;border:2px solid #4A1A3E"></span></div>
    <div class="grow col" style="gap:1px"><div style="font-family:var(--serif);font-size:21px;line-height:1.15">${esc(S.partner)}</div><div class="small" style="font-size:12px">${T.typing ? 'typing…' : 'Online · feeling ' + esc(S.partnerMood.mood.toLowerCase())}</div></div>
    <button class="g icon-btn" data-a="call" data-k="voice" aria-label="Voice call">${ic('phone')}</button>
    <button class="g icon-btn" data-a="call" data-k="video" aria-label="Video call">${ic('video')}</button>
  </header>
  <div class="msgs" id="msgs" role="log" aria-label="Messages">
    ${list}
    ${T.typing ? `<div class="bub them" style="align-self:flex-start;font-size:13.5px;color:var(--muted)">${esc(S.partner)} is typing…</div>` : ''}
  </div>
  <div class="hs" style="flex-shrink:0">${quick.map((q) => `<button class="g chip" data-a="quick" data-q="${esc(q)}">${esc(q)}</button>`).join('')}</div>
  <form class="g composer" data-f="send">
    <label for="chat-input" style="position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0)">Message ${esc(S.partner)}</label>
    <input id="chat-input" name="text" autocomplete="off" placeholder="Message ${esc(S.partner)}…" value="${esc(T.draft)}" enterkeyhint="send">
    <button type="submit" aria-label="Send" style="width:42px;height:42px;border-radius:50%;background:var(--accent);color:white;display:flex;align-items:center;justify-content:center;flex-shrink:0">${ic('send')}</button>
  </form>
</main>`;
}

function dates() {
  const since = Math.max(0, diffDays(S.lastDate.date, today()));
  const left = S.freq - since, overdue = left < 0;
  const planned = upcoming().filter((e) => e.kind === 'date');
  const plannedTitles = new Set(planned.map((e) => e.title));
  const ideas = IDEAS.filter((d) => T.filter === 'All' || d.cat === T.filter);
  const due = overdue ? `Your next date was due ${-left} day${left === -1 ? '' : 's'} ago. Time to plan one.` : left === 0 ? 'Your next date is due today.' : `Next date due in ${left} day${left === 1 ? '' : 's'}.`;
  return `<main class="screen" data-scroll="dates">
  <header class="col" style="gap:2px"><h1>Dates</h1><div class="sub">Keep the spark on schedule</div></header>
  <section class="g card col" style="gap:14px" aria-label="Date tracker">
    <div class="row between" style="align-items:flex-start">
      <div class="col" style="gap:6px">
        <div class="lbl">Last date</div>
        <div class="row" style="gap:8px;align-items:baseline"><span class="num" style="font-size:60px">${since}</span><span class="sub" style="font-size:14px">${since === 1 ? 'day ago' : 'days ago'}</span></div>
        <div class="small" style="font-size:13px">${esc(S.lastDate.place)} · ${fmt(S.lastDate.date, { weekday: 'short', day: 'numeric', month: 'short' })}</div>
      </div>
      <div style="font-size:12px;font-weight:700;padding:6px 10px;border-radius:10px;white-space:nowrap;${overdue ? 'background:var(--accent);color:white' : 'background:#A8F0C6;color:#123D25'}">${overdue ? 'Overdue' : 'On track'}</div>
    </div>
    <div class="divider"></div>
    <div class="col" style="gap:8px">
      <div style="font-size:12.5px;font-weight:600;color:var(--muted)">How often do you want a date?</div>
      <div class="seg" role="group" aria-label="Date frequency">${[[7, 'Weekly'], [14, 'Every 2 weeks'], [30, 'Monthly']].map(([n, l]) => `<button class="${S.freq === n ? 'on' : ''}" aria-pressed="${S.freq === n}" data-a="freq" data-n="${n}">${l}</button>`).join('')}</div>
      <div style="font-size:13.5px;color:var(--muted)">${due}</div>
    </div>
    <button class="btn btn-w btn-full" data-a="sheet" data-s="log">${ic('check', 18)}We went on a date</button>
  </section>
  ${planned.length ? `<section class="g" style="border-radius:20px;padding:4px 16px" aria-label="Coming up">
    <div class="lbl" style="padding:12px 0 2px">Coming up</div>
    ${planned.map((e) => `<div class="list-row"><div class="grow col" style="gap:2px"><div style="font-size:14.5px;font-weight:700">${esc(e.title)}</div><div class="small">${fmt(e.date, { weekday: 'short', day: 'numeric', month: 'short' })} · ${fmtTime(e.time)}</div></div><button class="btn btn-g btn-sm" data-a="delEvent" data-id="${e.id}">Cancel</button></div>`).join('')}
  </section>` : ''}
  <div class="row between" style="margin-top:4px"><h2>Ideas for you two</h2><button class="link" data-a="surprise">Surprise us</button></div>
  <div class="hs" role="group" aria-label="Filter ideas">${['All', 'Food', 'Creative', 'Active', 'Chill'].map((c) => `<button class="chip${T.filter === c ? ' on' : ''}" aria-pressed="${T.filter === c}" data-a="filter" data-c="${c}">${c}</button>`).join('')}</div>
  <section class="col" style="gap:10px" aria-label="Date ideas">
    ${ideas.map((d) => { const on = plannedTitles.has(d.title); return `<div class="g row" style="border-radius:18px;padding:12px${on ? ';border-color:var(--accent)' : ''}" data-idea="${d.id}">
      <div style="width:52px;height:52px;border-radius:14px;flex-shrink:0;display:flex;align-items:center;justify-content:center;background:${TINT[d.cat][0]};color:${TINT[d.cat][1]}">${ic(d.cat, 24)}</div>
      <div class="grow col" style="gap:3px"><div style="font-size:15px;font-weight:700">${esc(d.title)}</div><div class="small">${esc(d.desc)}</div><div style="font-size:12px;font-weight:600;color:var(--gold)">${esc(d.meta)}</div></div>
      ${on ? `<button class="btn btn-a btn-sm" data-a="go" data-t="calendar" aria-label="${esc(d.title)} is planned. Open calendar">${ic('check', 15)}Planned</button>` : `<button class="btn btn-g btn-sm" data-a="sheet" data-s="plan" data-id="${d.id}">Plan</button>`}
    </div>`; }).join('')}
  </section>
</main>`;
}

function calendar() {
  const { y, m } = T.month, first = new Date(y, m, 1), off = (first.getDay() + 6) % 7, dim = new Date(y, m + 1, 0).getDate(), t = today();
  const color = { me: 'var(--gold)', partner: 'var(--accent)', both: '#544778' };
  let cells = '';
  for (let i = 0; i < off; i++) cells += '<div></div>';
  for (let d = 1; d <= dim; d++) {
    const k = y + '-' + pad(m + 1) + '-' + pad(d), ev = eventsOn(k), sel = k === T.sel;
    cells += `<button class="day${sel ? ' sel' : ''}${k === t ? ' today' : ''}" data-a="pickDay" data-d="${k}" aria-pressed="${sel}" aria-label="${fmt(k, { weekday: 'long', day: 'numeric', month: 'long' })}${ev.length ? ', ' + ev.length + ' plan' + (ev.length > 1 ? 's' : '') : ''}">${d}<span class="dots">${ev.slice(0, 3).map((e) => `<i style="background:${sel ? 'var(--plum)' : color[e.by]}"></i>`).join('')}</span></button>`;
  }
  const evs = eventsOn(T.sel);
  return `<main class="screen" data-scroll="calendar">
  <header class="col" style="gap:2px"><h1>Calendar</h1><div class="sub">Everything that matters to you two</div></header>
  <section class="g card col" style="gap:10px;padding:14px 12px 12px" aria-label="Month">
    <div class="row between" style="padding:0 4px">
      <h2 style="font-size:24px">${first.toLocaleDateString('en-GB', { month: 'long', year: 'numeric' })}</h2>
      <div class="row" style="gap:6px"><button class="btn-g icon-btn" style="height:40px" data-a="month" data-n="-1" aria-label="Previous month">${ic('left', 18)}</button><button class="btn-g icon-btn" style="height:40px" data-a="month" data-n="1" aria-label="Next month">${ic('right', 18)}</button></div>
    </div>
    <div class="cal">${['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT', 'SUN'].map((d) => `<div class="dow">${d}</div>`).join('')}${cells}</div>
    <div class="row" style="gap:14px;padding:4px 4px 0;font-size:12px;color:var(--muted)">
      <span class="row" style="gap:6px"><i style="width:7px;height:7px;border-radius:4px;background:var(--gold)"></i>${esc(S.me)}</span>
      <span class="row" style="gap:6px"><i style="width:7px;height:7px;border-radius:4px;background:var(--accent)"></i>${esc(S.partner)}</span>
      <span class="row" style="gap:6px"><i style="width:7px;height:7px;border-radius:4px;background:#544778"></i>Both</span>
      ${t.slice(0, 7) !== y + '-' + pad(m + 1) ? `<button class="link" style="margin-left:auto;padding:0" data-a="goToday">Today</button>` : ''}
    </div>
  </section>
  <section class="g card col" style="gap:4px;padding:14px 16px" aria-label="Selected day">
    <div class="row between"><div class="grow" style="font-size:15px;font-weight:700">${T.sel === t ? 'Today, ' : ''}${fmt(T.sel, { weekday: T.sel === t ? 'short' : 'long', day: 'numeric', month: 'long' })}</div><button class="btn btn-w btn-sm" data-a="sheet" data-s="event">${ic('plus', 15)}Add</button></div>
    ${evs.length ? evs.map((e) => `<div class="list-row">
      <div class="avatar" style="width:34px;height:34px;font-family:var(--sans);font-size:12.5px;font-weight:700;color:var(--plum);background:${color[e.by]}">${e.by === 'both' ? 'Us' : esc(initial(who(e.by)))}</div>
      <div class="grow col" style="gap:2px"><div style="font-size:14.5px;font-weight:700">${esc(e.title)}</div><div class="small">${fmtTime(e.time)} · ${e.by === 'both' ? 'Both of you' : 'Added by ' + esc(who(e.by))}${e.kind === 'date' ? ' · Date' : ''}</div></div>
      <button class="icon-btn" data-a="delEvent" data-id="${e.id}" aria-label="Delete ${esc(e.title)}" style="opacity:.75">${ic('trash', 18)}</button>
    </div>`).join('') : '<div class="small" style="padding:8px 0 4px">Nothing planned yet. A perfect day for something sweet.</div>'}
  </section>
  <div class="row between"><h2>Reminders</h2><button class="link" data-a="sheet" data-s="reminder">Add reminder</button></div>
  <section class="g" style="border-radius:20px;padding:2px 16px" aria-label="Reminders">
    ${S.reminders.length ? S.reminders.map((r) => `<div class="list-row">
      <div class="grow col" style="gap:2px"><div style="font-size:14.5px;font-weight:700">${esc(r.title)}</div><div class="small">${esc(r.sub)}</div></div>
      <button class="icon-btn" style="width:36px;opacity:.6" data-a="delRem" data-id="${r.id}" aria-label="Delete reminder ${esc(r.title)}">${ic('close', 16)}</button>
      ${sw(r.on, 'toggleRem', 'Reminder: ' + r.title, ` data-id="${r.id}"`)}
    </div>`).join('') : '<div class="small" style="padding:14px 0">No reminders yet.</div>'}
  </section>
</main>`;
}

function us() {
  const k = today(), qi = qIndex(), q = QUESTIONS[qi], ans = S.answers[k] || {};
  return `<main class="screen" data-scroll="us">
  <header class="row between"><div class="col" style="gap:2px"><h1>Us</h1><div class="sub">How you’re both doing today</div></div><button class="g icon-btn" data-a="sheet" data-s="settings" aria-label="Settings">${ic('gear')}</button></header>
  <section class="g card col" style="gap:14px" aria-label="Moods">
    <div class="lbl">How are you feeling?</div>
    <div style="display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:6px" role="group" aria-label="Your mood">
      ${MOODS.map((md) => { const on = S.myMood === md; return `<button data-a="myMood" data-m="${md}" aria-pressed="${on}" style="height:72px;border-radius:14px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:6px;font-size:12px;font-weight:600;${on ? 'background:#ffe5ed;color:var(--accent)' : 'border:1px solid rgba(255,255,255,.18);background:rgba(255,255,255,.08)'}">${ic(md, 26)}${md}</button>`; }).join('')}
    </div>
    <div class="small">${esc(S.partner)} sees your mood and gets a gentle heads-up when it changes.</div>
    <div class="divider"></div>
    <div class="row">
      <div class="avatar av-p" style="width:44px;height:44px;font-size:20px">${esc(initial(S.partner))}</div>
      <div class="grow col" style="gap:2px"><div style="font-size:14.5px;font-weight:700">${esc(S.partner)} is feeling ${esc(S.partnerMood.mood.toLowerCase())}</div><div class="small">“${esc(S.partnerMood.note)}”</div></div>
      <button class="btn btn-a btn-sm" data-a="love">Send love</button>
    </div>
    <div class="row">${ic('bell', 20, 'color:var(--gold)')}<div class="grow" style="font-size:13.5px;line-height:1.35">Notify me when ${esc(S.partner)}’s mood changes</div>${sw(S.notify, 'toggleNotify', 'Mood notifications')}</div>
  </section>
  <section class="g card col" style="gap:12px" aria-label="Daily love question">
    <div class="lbl">Today’s love question</div>
    <div style="font-family:var(--serif);font-style:italic;font-size:23px;line-height:1.25">${esc(q[0])}</div>
    ${ans.mine ? `<div style="background:#f6f5f8;border-radius:14px;padding:12px 14px" class="col"><div class="small" style="font-weight:700;font-size:11.5px">You</div><div style="font-family:var(--script);font-size:24px;line-height:1.2">${esc(ans.mine)}</div></div>` : `<form class="col" style="gap:10px" data-f="answer">
      <label for="answer" class="small" style="font-weight:600">Your answer</label>
      <textarea id="answer" name="answer" class="input" rows="3" maxlength="240" placeholder="Write something sweet…">${esc(T.answerDraft)}</textarea>
      <button class="btn btn-w btn-full" type="submit">Share my answer</button>
    </form>`}
    ${ans.theirs ? `<div style="background:rgba(255,143,174,.18);border-radius:14px;padding:12px 14px" class="col"><div class="small" style="font-weight:700;font-size:11.5px">${esc(S.partner)}</div><div style="font-family:var(--script);font-size:24px;line-height:1.2">${esc(ans.theirs)}</div></div>`
      : `<div class="row small" style="border:1.5px dashed var(--line);border-radius:14px;padding:12px 14px;gap:10px;font-size:13px">${ic('lock', 18)}${ans.mine ? 'Waiting for ' + esc(S.partner) + '. Their answer opens as soon as they reply.' : esc(S.partner) + '’s answer stays hidden until you both reply.'}</div>`}
  </section>
  <div class="row between"><h2>Our memories</h2></div>
  <div class="hs">
    ${[['First Christmas lights', 'December 2024', 'heart', 'rgba(201,48,94,.35)', '#992244'], ['Lekki canopy walk', 'March 2025', 'pin', '', '#246143'], ['Surprise birthday', 'January 2026', 'gift', '', 'var(--gold)'], ['Road trip to Ibadan', 'June 2026', 'pin', '', '#255992']].map(([t, d, icn, bg, c]) => `<div class="g col" style="width:136px;height:150px;flex-shrink:0;border-radius:18px;padding:12px;justify-content:space-between${bg ? ';background:' + bg : ''}">${ic(icn, 26, 'color:' + c)}<div><div style="font-family:var(--serif);font-size:17px;line-height:1.2">${t}</div><div class="small" style="font-size:11.5px;margin-top:3px">${d}</div></div></div>`).join('')}
  </div>
  <h2 style="margin-top:4px">More for you two</h2>
  <section class="grid2" style="gap:10px">
    <button class="g card col" style="gap:8px;padding:14px;border-radius:18px;text-align:left" data-a="sheet" data-s="playlist"><div class="row" style="gap:8px;font-weight:700;font-size:14.5px">${ic('music', 18, 'color:var(--gold)')}Playlist</div><div class="small">${S.playlist.length} songs · add yours</div></button>
    <div class="g card col" style="gap:8px;padding:14px;border-radius:18px"><div class="row" style="gap:8px;font-weight:700;font-size:14.5px">${ic('flame', 18, 'color:var(--gold)')}${S.streak}-day streak</div><div class="small">You both checked in every day</div></div>
    <button class="g card col" style="gap:8px;padding:14px;border-radius:18px;text-align:left" data-a="go" data-t="dates"><div class="row" style="gap:8px;font-weight:700;font-size:14.5px">${ic('list', 18, 'color:var(--gold)')}Date ideas</div><div class="small">${IDEAS.length} ideas · plan one</div></button>
    <div class="g card col" style="gap:8px;padding:14px;border-radius:18px"><div class="row" style="gap:8px;font-weight:700;font-size:14.5px">${ic('talk', 18, 'color:var(--gold)')}Love languages</div><div class="small">${esc(S.partner)}: quality time</div></div>
    <div class="g card row" style="gap:6px;padding:10px 10px 10px 14px;border-radius:18px;grid-column:1 / -1">
      ${ic('faceid', 22, 'color:var(--gold)')}<div class="grow col" style="gap:2px"><div style="font-weight:700;font-size:14.5px">Face ID lock</div><div class="small">${S.lock ? 'Lovas asks to unlock each time it opens' : 'Off. Anyone with your phone can open Lovas'}</div></div>${sw(S.lock, 'toggleLock', 'Face ID lock')}
    </div>
  </section>
</main>`;
}

/* ---------- overlays ---------- */
function alertBanner() {
  const pm = S.partnerMood;
  return `<div class="alert" role="alert">
  <div class="row" style="align-items:flex-start;gap:10px">
    <div class="avatar av-p" style="width:38px;height:38px;font-size:18px">${esc(initial(S.partner))}</div>
    <div class="grow col" style="gap:2px">
      <div style="font-size:11px;font-weight:700;letter-spacing:.8px;color:var(--muted)">LOVAS · NOW</div>
      <div style="font-size:14.5px;font-weight:700">${esc(S.partner)} is feeling ${esc(pm.mood.toLowerCase())}</div>
      <div class="small" style="font-size:13px">“${esc(pm.note)}.” Send some love?</div>
    </div>
    <button data-a="closeAlert" aria-label="Dismiss" class="icon-btn" style="width:34px;height:34px;margin:-6px -6px 0 0">${ic('close', 18)}</button>
  </div>
  <div style="display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px">
    <button class="btn btn-w btn-sm" data-a="call" data-k="voice">Call</button>
    <button class="btn btn-g btn-sm" data-a="hug">Send a hug</button>
    <button class="btn btn-g btn-sm" data-a="note">Leave a note</button>
  </div>
</div>`;
}
function callScreen() {
  const el = T.callAt ? Math.max(0, Math.floor((Date.now() - T.callAt) / 1000)) : 0;
  return `<div class="cover" role="dialog" aria-label="${T.call === 'video' ? 'Video' : 'Voice'} call with ${esc(S.partner)}">
  <div class="col" style="align-items:center;gap:12px">
    <div class="lbl" style="font-size:12px">${T.call === 'video' ? 'Video call' : 'Voice call'}</div>
    <div class="avatar av-p ring" style="width:116px;height:116px;font-size:50px">${esc(initial(S.partner))}</div>
    <div style="font-family:var(--serif);font-size:38px;margin-top:10px">${esc(S.partner)}</div>
    <div class="sub" style="font-size:15px" data-calltime>${T.callAt ? pad(Math.floor(el / 60)) + ':' + pad(el % 60) : 'Calling…'}</div>
  </div>
  <div class="row" style="gap:28px;align-items:flex-start">
    <div class="col" style="align-items:center;gap:8px;font-size:12.5px"><button class="ctl" data-a="mute" aria-pressed="${T.muted}" aria-label="Mute">${ic('mic', 24)}</button>Mute</div>
    <div class="col" style="align-items:center;gap:8px;font-size:12.5px"><button class="ctl" data-a="endCall" aria-label="End call" style="background:#E5484D">${ic('phone', 26, 'transform:rotate(135deg)')}</button>End</div>
    <div class="col" style="align-items:center;gap:8px;font-size:12.5px"><button class="ctl" data-a="speaker" aria-pressed="${T.speaker}" aria-label="Speaker">${ic('speaker', 24)}</button>Speaker</div>
  </div>
</div>`;
}
function lockScreen() {
  return `<div class="cover" style="justify-content:center;gap:28px;background:rgba(24,6,20,.6)" role="dialog" aria-label="Lovas is locked">
  <div class="brand" style="font-size:44px">Lovas</div>
  <div style="width:92px;height:92px;border-radius:24px;display:flex;align-items:center;justify-content:center;background:rgba(255,255,255,.12);border:1px solid rgba(255,255,255,.25);color:${T.scanning ? 'var(--accent)' : '#fff'}" class="${T.scanning ? 'ring' : ''}">${ic(T.scanning ? 'check' : 'faceid', 48)}</div>
  <div class="sub" style="text-align:center">${T.scanning ? 'Unlocking…' : 'Your private space for two'}</div>
  <button class="btn btn-w" style="min-width:200px" data-a="unlock">Unlock with Face ID</button>
</div>`;
}
function sheet() {
  const s = T.sheet; if (!s) return '';
  const head = (title) => `<div class="grab"></div><div class="row between"><h2>${title}</h2><button class="g icon-btn" data-a="closeSheet" aria-label="Close" style="width:40px;height:40px;border-radius:12px">${ic('close', 18)}</button></div>`;
  let body = '';
  if (s.type === 'plan') {
    const d = IDEAS.find((x) => x.id === s.id);
    body = head('Plan ' + esc(d.title.toLowerCase())) + `<form class="col" style="gap:14px" data-f="plan" data-id="${d.id}">
      <div class="small" style="font-size:13.5px">${esc(d.desc)} ${esc(d.meta)}</div>
      <div class="grid2"><div class="field"><label for="p-date">Day</label><input class="input" id="p-date" name="date" type="date" required value="${nextDow(5)}" min="${today()}"></div>
      <div class="field"><label for="p-time">Time</label><input class="input" id="p-time" name="time" type="time" value="19:00"></div></div>
      <button class="btn btn-w btn-full" type="submit">Add to our calendar</button></form>`;
  } else if (s.type === 'event') {
    body = head('Add to calendar') + `<form class="col" style="gap:14px" data-f="event">
      <div class="field"><label for="e-title">What’s happening?</label><input class="input" id="e-title" name="title" required maxlength="60" placeholder="Date night, birthday, trip…"></div>
      <div class="grid2"><div class="field"><label for="e-date">Day</label><input class="input" id="e-date" name="date" type="date" required value="${T.sel}"></div>
      <div class="field"><label for="e-time">Time (optional)</label><input class="input" id="e-time" name="time" type="time"></div></div>
      <div class="field"><label for="e-by">Who’s it for?</label><select class="input" id="e-by" name="by"><option value="both">Both of us</option><option value="me">${esc(S.me)}</option><option value="partner">${esc(S.partner)}</option></select></div>
      <label class="row small" style="gap:10px;font-size:14px;color:var(--plum)"><input type="checkbox" name="isDate" style="width:20px;height:20px;accent-color:#FF8FAE"> This is a date</label>
      <button class="btn btn-w btn-full" type="submit">Save</button></form>`;
  } else if (s.type === 'reminder') {
    body = head('New reminder') + `<form class="col" style="gap:14px" data-f="reminder">
      <div class="field"><label for="r-title">Remind me about</label><input class="input" id="r-title" name="title" required maxlength="60" placeholder="Her favourite flowers"></div>
      <div class="field"><label for="r-sub">Details (optional)</label><input class="input" id="r-sub" name="sub" maxlength="80" placeholder="Sunflowers, every Friday"></div>
      <button class="btn btn-w btn-full" type="submit">Add reminder</button></form>`;
  } else if (s.type === 'log') {
    body = head('Log your date') + `<form class="col" style="gap:14px" data-f="log">
      <div class="field"><label for="l-place">Where did you go?</label><input class="input" id="l-place" name="place" required maxlength="60" placeholder="Rooftop dinner in Ikoyi"></div>
      <div class="field"><label for="l-date">When?</label><input class="input" id="l-date" name="date" type="date" required value="${today()}" max="${today()}"></div>
      <button class="btn btn-w btn-full" type="submit">Save date</button></form>`;
  } else if (s.type === 'playlist') {
    body = head('Our playlist') + `<div class="col">${S.playlist.map((p, i) => `<div class="list-row">
      <button data-a="playTrack" data-i="${i}" aria-label="Play ${esc(p.t)}" style="width:40px;height:40px;border-radius:12px;flex-shrink:0;display:flex;align-items:center;justify-content:center;${i === S.track ? 'background:var(--accent);color:white' : 'background:rgba(255,255,255,.12)'}">${icFill(i === S.track && T.playing ? PAUSE : PLAY, 16)}</button>
      <div class="grow col" style="gap:2px"><div style="font-weight:700">${esc(p.t)}</div><div class="small">${esc(p.a)} · added by ${esc(who(p.by))}</div></div>
      <button class="icon-btn" style="width:36px;opacity:.6" data-a="delSong" data-i="${i}" aria-label="Remove ${esc(p.t)}">${ic('close', 16)}</button></div>`).join('')}</div>
      <form class="col" style="gap:10px" data-f="song"><div class="grid2"><div class="field"><label for="s-t">Song</label><input class="input" id="s-t" name="t" required maxlength="50"></div><div class="field"><label for="s-a">Artist</label><input class="input" id="s-a" name="a" maxlength="50"></div></div><button class="btn btn-w btn-full" type="submit">${ic('plus', 16)}Add song</button></form>`;
  } else if (s.type === 'settings') {
    body = head('Settings') + `<form class="col" style="gap:14px" data-f="settings">
      <div class="grid2"><div class="field"><label for="st-me">Your name</label><input class="input" id="st-me" name="me" required maxlength="20" value="${esc(S.me)}"></div><div class="field"><label for="st-p">Partner’s name</label><input class="input" id="st-p" name="partner" required maxlength="20" value="${esc(S.partner)}"></div></div>
      <div class="field"><label for="st-since">Together since</label><input class="input" id="st-since" name="since" type="date" required value="${S.since}" max="${today()}"></div>
      <button class="btn btn-w btn-full" type="submit">Save changes</button></form>
      <div class="divider"></div>
      <div class="col" style="gap:8px"><div class="lbl">Try it out</div>
      <button class="btn btn-g btn-full" data-a="simulate">Show ${esc(S.partner)} changing mood</button>
      <button class="btn btn-g btn-full" data-a="reset" style="color:#bf2844">Reset all data</button></div>
      <div class="small">Local demo only. Partner replies, notifications, calls, music playback and Face ID are simulated. Data stays in this browser.</div>`;
  }
  return `<div class="sheet-wrap" data-a="backdrop"><div class="sheet" role="dialog" aria-modal="true">${body}</div></div>`;
}

/* ---------- render ---------- */
function render() {
  const a = document.activeElement, fid = a && a.id, fsel = a && a.selectionStart;
  const vals = {}; app.querySelectorAll('input[id],textarea[id],select[id]').forEach((el) => { vals[el.id] = el.type === 'checkbox' ? el.checked : el.value; });
  const sc = app.querySelector('.screen'), key = sc && sc.dataset.scroll, top = sc ? sc.scrollTop : 0;
  const sheetEl = app.querySelector('.sheet'), sheetTop = sheetEl ? sheetEl.scrollTop : 0;
  const screens = { home, chat, dates, calendar, us };
  app.innerHTML = screens[T.tab]() + navBar() +
    (T.alert ? alertBanner() : '') + (T.call ? callScreen() : '') + sheet() +
    (T.toast ? `<div class="toast" role="status">${esc(T.toast)}</div>` : '') +
    (S.lock && !T.unlocked ? lockScreen() : '');
  const sc2 = app.querySelector('.screen');
  if (sc2 && sc2.dataset.scroll === key) sc2.scrollTop = top;
  const sh2 = app.querySelector('.sheet'); if (sh2) sh2.scrollTop = sheetTop;
  Object.keys(vals).forEach((id) => { const el = document.getElementById(id); if (!el) return; if (el.type === 'checkbox') el.checked = vals[id]; else if (el.value !== vals[id]) el.value = vals[id]; });
  if (fid) { const el = document.getElementById(fid); if (el) { el.focus({ preventScroll: true }); try { if (fsel != null) el.setSelectionRange(fsel, fsel); } catch (e) { /* not text */ } } }
  const ms = document.getElementById('msgs'); if (ms) ms.scrollTop = ms.scrollHeight;
  tick(true);
}
function commit() { save(); render(); }
let toastTimer;
function toast(msg) { T.toast = saveFailed ? 'Changes unsaved. Check browser storage.' : msg; clearTimeout(toastTimer); toastTimer = setTimeout(() => { T.toast = ''; const el = app.querySelector('.toast'); if (el) el.remove(); }, 2600); render(); }
function go(tab) { T.tab = tab; T.alert = false; if (location.hash !== '#' + tab) { try { history.pushState(null, '', '#' + tab); } catch (e) { location.hash = tab; } } render(); const sc = app.querySelector('.screen'); if (sc) sc.scrollTop = 0; }
window.addEventListener('popstate', () => { const t = (location.hash || '#home').slice(1); if (t !== T.tab && ['home', 'chat', 'dates', 'calendar', 'us'].includes(t)) { T.tab = t; render(); } });

/* ---------- chat logic ---------- */
let replyTimers = [];
function send(text) {
  const t = String(text || '').trim(); if (!t) return;
  S.msgs.push({ id: uid(), from: 'me', text: t, at: Date.now() });
  if (S.msgs.length > 200) S.msgs = S.msgs.slice(-200);
  T.draft = ''; T.typing = false; replyTimers.forEach(clearTimeout);
  const ci = document.getElementById('chat-input'); if (ci) ci.value = '';
  commit();
  replyTimers = [
    setTimeout(() => { T.typing = true; if (T.tab === 'chat') render(); }, 900),
    setTimeout(() => {
      T.typing = false; S.msgs.push({ id: uid(), from: 'partner', text: REPLIES[S.ri % REPLIES.length], at: Date.now() }); S.ri++;
      save(); if (T.tab === 'chat') render(); else toast(S.partner + ' replied in Chat');
    }, 2800)
  ];
}

/* ---------- actions ---------- */
let callTimer, unlockTimer, answerTimer;
const A = {
  go: (d) => go(d.t),
  sheet: (d) => { T.sheet = { type: d.s, id: d.id ? Number(d.id) : null }; T.alert = false; render(); const f = app.querySelector('.sheet input:not([type=hidden]),.sheet select'); if (f && d.s !== 'settings' && d.s !== 'playlist') f.focus({ preventScroll: true }); },
  closeSheet: () => { T.sheet = null; render(); },
  backdrop: (d, el, e) => { if (e.target === el) { T.sheet = null; render(); } },
  showAlert: () => { T.alert = true; render(); },
  closeAlert: () => { T.alert = false; render(); },
  hug: () => { T.alert = false; send('Sending you a big hug'); toast('Hug sent to ' + S.partner); },
  note: () => { T.alert = false; go('chat'); const i = document.getElementById('chat-input'); if (i) i.focus(); },
  love: () => {
    S.msgs.push({ id: uid(), from: 'sys', text: S.me + ' sent a little love', at: Date.now() });
    save(); toast(S.partner + ' knows you’re thinking of them');
    const h = app.querySelector('[data-heart]'); if (h) { h.classList.remove('beat'); void h.offsetWidth; h.classList.add('beat'); }
  },
  quick: (d) => send(d.q),
  call: (d) => { clearTimeout(callTimer); T.call = d.k; T.callAt = 0; T.muted = false; T.speaker = false; T.alert = false; render(); callTimer = setTimeout(() => { T.callAt = Date.now(); render(); }, 2400); },
  endCall: () => {
    clearTimeout(callTimer);
    if (T.callAt) { const s = Math.floor((Date.now() - T.callAt) / 1000); S.msgs.push({ id: uid(), from: 'sys', text: (T.call === 'video' ? 'Video' : 'Voice') + ' call · ' + Math.floor(s / 60) + ':' + pad(s % 60), at: Date.now() }); save(); }
    T.call = null; T.callAt = 0; render();
  },
  mute: () => { T.muted = !T.muted; render(); },
  speaker: () => { T.speaker = !T.speaker; render(); },
  play: () => { if (!S.playlist.length) return; T.playing = !T.playing; render(); },
  nextTrack: () => { if (!S.playlist.length) return; S.track = (S.track + 1) % S.playlist.length; T.prog = 0; T.playing = true; commit(); },
  playTrack: (d) => { const i = Number(d.i); if (i === S.track) T.playing = !T.playing; else { S.track = i; T.prog = 0; T.playing = true; } commit(); },
  delSong: (d) => { const i = Number(d.i); const s = S.playlist.splice(i, 1)[0]; if (i < S.track) S.track--; if (S.track >= S.playlist.length) S.track = 0; if (!S.playlist.length) T.playing = false; commit(); toast('Removed ' + s.t); },
  freq: (d) => { S.freq = Number(d.n); commit(); },
  filter: (d) => { T.filter = d.c; render(); },
  surprise: () => {
    const planned = new Set(upcoming().map((e) => e.title));
    const pool = IDEAS.filter((x) => !planned.has(x.title)); if (!pool.length) { toast('You’ve planned them all!'); return; }
    const d = pool[Math.floor(Math.random() * pool.length)]; T.filter = 'All'; T.sheet = { type: 'plan', id: d.id }; render();
  },
  delEvent: (d) => { const e = S.events.find((x) => x.id === d.id); S.events = S.events.filter((x) => x.id !== d.id); commit(); if (e) toast('Removed ' + e.title); },
  pickDay: (d) => { T.sel = d.d; render(); },
  openDay: (d) => { T.sel = d.d; const p = parse(d.d); T.month = { y: p.getFullYear(), m: p.getMonth() }; go('calendar'); },
  month: (d) => { const p = new Date(T.month.y, T.month.m + Number(d.n), 1); T.month = { y: p.getFullYear(), m: p.getMonth() }; render(); },
  goToday: () => { const p = new Date(); T.month = { y: p.getFullYear(), m: p.getMonth() }; T.sel = today(); render(); },
  toggleRem: (d) => { const r = S.reminders.find((x) => x.id === d.id); if (!r) return; r.on = !r.on; commit(); toast((r.on ? 'Reminder on: ' : 'Reminder off: ') + r.title); },
  delRem: (d) => { const r = S.reminders.find((x) => x.id === d.id); S.reminders = S.reminders.filter((x) => x.id !== d.id); commit(); if (r) toast('Deleted ' + r.title); },
  myMood: (d) => { if (S.myMood === d.m) return; S.myMood = d.m; S.msgs.push({ id: uid(), from: 'sys', text: S.me + ' is feeling ' + d.m.toLowerCase(), at: Date.now() }); commit(); toast(S.partner + ' will see you’re feeling ' + d.m.toLowerCase()); },
  toggleNotify: () => { S.notify = !S.notify; commit(); toast(S.notify ? 'Mood alerts on' : 'Mood alerts off'); },
  toggleLock: () => { S.lock = !S.lock; T.unlocked = true; commit(); toast(S.lock ? 'Face ID lock on. Lovas will ask next time it opens.' : 'Face ID lock off'); },
  unlock: () => { if (T.scanning) return; T.scanning = true; render(); unlockTimer = setTimeout(() => { T.scanning = false; T.unlocked = true; render(); }, 900); },
  simulate: () => {
    const opts = MOODS.filter((m) => m !== S.partnerMood.mood), m = opts[Math.floor(Math.random() * opts.length)];
    S.partnerMood = { mood: m, note: MOOD_NOTES[m], at: Date.now() };
    S.msgs.push({ id: uid(), from: 'sys', text: S.partner + ' changed their mood to ' + m, at: Date.now() });
    T.sheet = null; save();
    if (S.notify) { T.alert = true; render(); } else toast(S.partner + ' changed their mood (alerts are off)');
  },
  reset: () => {
    if (!confirm('Reset Lovas? This clears your chats, plans and settings in this browser.')) return;
    replyTimers.forEach(clearTimeout);
    [answerTimer, callTimer, unlockTimer, toastTimer].forEach(clearTimeout);
    S = seed();
    Object.assign(T, initialUI());
    app.replaceChildren();
    commit();
    toast('Fresh start');
  }
};
const F = {
  send: (fd) => send(fd.get('text')),
  plan: (fd, f) => {
    const d = IDEAS.find((x) => x.id === Number(f.dataset.id)); const date = fd.get('date');
    S.events.push({ id: uid(), date, time: fd.get('time') || '', title: d.title, by: 'me', kind: 'date' });
    T.sheet = null; commit(); toast(d.title + ' planned for ' + fmt(date, { weekday: 'short', day: 'numeric', month: 'short' }) + '. ' + S.partner + ' will be notified.');
  },
  event: (fd) => {
    const date = fd.get('date');
    S.events.push({ id: uid(), date, time: fd.get('time') || '', title: String(fd.get('title')).trim(), by: fd.get('by'), kind: fd.get('isDate') ? 'date' : 'plan' });
    T.sel = date; const p = parse(date); T.month = { y: p.getFullYear(), m: p.getMonth() }; T.sheet = null; commit(); toast('Added to your calendar');
  },
  reminder: (fd) => { S.reminders.push({ id: uid(), title: String(fd.get('title')).trim(), sub: String(fd.get('sub') || '').trim() || 'Reminder', on: true }); T.sheet = null; commit(); toast('Reminder added'); },
  log: (fd) => {
    const date = fd.get('date'), place = String(fd.get('place')).trim();
    if (date >= S.lastDate.date) S.lastDate = { date, place };
    S.events.push({ id: uid(), date, time: '', title: place, by: 'both', kind: 'date', completed: true });
    T.sheet = null; commit(); toast('Date saved to your history.');
  },
  song: (fd) => { S.playlist.push({ t: String(fd.get('t')).trim(), a: String(fd.get('a') || '').trim() || 'Unknown artist', by: 'me' }); commit(); toast('Added to your playlist'); },
  answer: (fd) => {
    const v = String(fd.get('answer') || '').trim(); if (!v) { toast('Write your answer first'); return; }
    S.answers[today()] = { mine: v, replyAt: Date.now() + 3500, question: qIndex() };
    T.answerDraft = '';
    commit();
    resumeAnswer();
  },
  settings: (fd) => { S.me = String(fd.get('me')).trim() || S.me; S.partner = String(fd.get('partner')).trim() || S.partner; S.since = fd.get('since') || S.since; T.sheet = null; commit(); toast('Saved'); }
};
app.addEventListener('click', (e) => { const el = e.target.closest('[data-a]'); if (!el || !app.contains(el)) return; const fn = A[el.dataset.a]; if (fn) fn(el.dataset, el, e); });
app.addEventListener('submit', (e) => { e.preventDefault(); const f = e.target; const fn = F[f.dataset.f]; if (fn) fn(new FormData(f), f); });
app.addEventListener('input', (e) => { if (e.target.id === 'chat-input') T.draft = e.target.value; if (e.target.id === 'answer') T.answerDraft = e.target.value; });
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') { if (T.sheet) { T.sheet = null; render(); } else if (T.alert) { T.alert = false; render(); } } });

/* ---------- clock ---------- */
function tick(onlyPaint) {
  const now = Date.now();
  const a = anniversary();
  const diff = Math.max(0, a.end - now);
  const vals = { d: Math.floor(diff / DAY), h: pad(Math.floor(diff / 3600000) % 24), m: pad(Math.floor(diff / 60000) % 60), s: pad(Math.floor(diff / 1000) % 60) };
  app.querySelectorAll('[data-cd]').forEach((el) => { el.textContent = vals[el.dataset.cd]; });
  const pct = Math.min(100, Math.max(0, (now - a.start) / (a.end - a.start) * 100));
  const yb = app.querySelector('[data-yearbar]'); if (yb) yb.style.width = pct.toFixed(1) + '%';
  const yp = app.querySelector('[data-yearpct]'); if (yp) yp.textContent = Math.floor(pct) + '%';
  if (T.call && T.callAt) { const el = app.querySelector('[data-calltime]'); const s = Math.floor((now - T.callAt) / 1000); if (el) el.textContent = pad(Math.floor(s / 60)) + ':' + pad(s % 60); }
  if (onlyPaint) return;
  if (T.playing && S.playlist.length) {
    T.prog += 0.7;
    if (T.prog >= 100) { T.prog = 0; S.track = (S.track + 1) % S.playlist.length; save(); if (T.tab === 'home' && !T.sheet) render(); return; }
    const p = app.querySelector('[data-prog]'); if (p) p.style.width = T.prog + '%';
  }
}
setInterval(() => tick(false), 1000);

function resumeAnswer() {
  clearTimeout(answerTimer);
  const key = today(), answer = S.answers[key];
  if (!answer?.mine || answer.theirs) return;
  answerTimer = setTimeout(() => {
    if (S.answers[key] !== answer) return;
    answer.theirs = QUESTIONS[answer.question ?? qIndex()][1];
    save();
    if (key === today()) toast(S.partner + ' answered. Both answers are open.');
  }, Math.max(0, (answer.replyAt || 0) - Date.now()));
}

/* ---------- start ---------- */
resumeAnswer();
render();
})();
