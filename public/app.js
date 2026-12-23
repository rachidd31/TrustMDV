/* TrustMDV frontend. The whole community fits in one /api/state payload; ranking happens here. */
{
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const DAY = 864e5, WEEKS = 12;
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;

/* ---- safe HTML: every ${value} is escaped unless it is itself html`` ---- */
const esc = v => String(v).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const val = v => v == null || v === false ? '' : Array.isArray(v) ? v.map(val).join('') : v instanceof Html ? v.s : esc(v);
class Html { constructor(s) { this.s = s; } }
const html = (p, ...v) => new Html(p.reduce((a, x, i) => a + x + (i < v.length ? val(v[i]) : ''), ''));
const put = (el, h) => { el.innerHTML = val(h); };
const link = u => /^https:\/\//i.test(u || '') ? u : null;

/* ---- data ---- */
const CATS = ['AI', 'Web app', 'Mobile', 'Dev tool', 'Game', 'Bot', 'Data', 'Learning', 'Other'];
const KINDS = { code: 'Code', design: 'Design', docs: 'Docs', testing: 'Testing', idea: 'Ideas', other: 'Other' };
const COLORS = ['#ffd23f', '#ff8a6b', '#8fe3ff', '#ffa3d1', '#7ee8b5', '#e8c79c', '#ffb347', '#cdbcff', '#d3f36b', '#ff9db0'];
let S = { me: null, config: {}, projects: [], users: [], contributions: [] };
let P = [], U = new Map(), metric = 'contributors', racing = 0;
const F = { q: '', cat: 'All', sort: 'contributors', open: false };

const METRICS = {
  contributors: { tab: 'Contributors', sort: 'Most contributors', get: p => p.people ?? Math.max(p.crew.length, p.gh?.people || 0) },
  stars: { tab: 'Stars', sort: 'Most stars', get: p => p.stars ?? 0 },
  growth: { tab: 'Growing fastest', sort: 'Growing fastest', get: p => p.new30 ?? p.crew.filter(c => c.at > Date.now() - 30 * DAY).length },
  commits: { tab: 'Commits', sort: 'Most commits this month', get: p => p.commits30 ?? 0 },
  forks: { tab: 'Forks', sort: 'Most forks', get: p => p.forks ?? 0 },
};
const NOTES = {
  contributors: 'People who contributed at least once.', stars: 'GitHub stars.',
  growth: 'New contributors in the last 30 days.', commits: 'GitHub commits in the last 30 days.', forks: 'GitHub forks.',
};

const api = window.DEMO_API || (async (method, path, body) => {
  let r;
  try { r = await fetch('/api/' + path, { method, headers: body ? { 'content-type': 'application/json' } : {}, body: body && JSON.stringify(body) }); }
  catch { throw new Error('No connection. Check your internet and try again.'); }
  const d = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(d.error || 'The server had a problem. Try again in a minute.');
  return d;
});

// our own projects always come before the examples
const rank = (list, get) => [...list].sort((a, b) => !!a.sample - !!b.sample || get(b) - get(a) || METRICS.contributors.get(b) - METRICS.contributors.get(a) || (b.stars ?? 0) - (a.stars ?? 0) || a.name.localeCompare(b.name));
// example repositories carry a weekly count; members' projects are counted from their log
const ours = () => P.some(p => !p.sample), onTrack = () => ours() ? P.filter(p => !p.sample) : P; // examples leave the track once we have a project
const crewAt = (p, t) => p.hist ? p.hist[Math.max(0, 12 - Math.round((Date.now() - t) / (7 * DAY)))] : p.crew.filter(c => c.at <= t).length;
const size = p => METRICS.contributors.get(p), unit = p => p.sample ? 'commit' : 'contribution';
// Contributor faces: Discord members who logged, plus GitHub committers for projects with a repo, capped to the real count.
function faces(p) {
  if (p.sample || !p.gh || !(p.gh.top && p.gh.top.length)) return p.crew;
  const have = new Set(p.crew.map(c => (c.u.github || '').toLowerCase()).filter(Boolean));
  const extra = p.gh.top.filter(g => !have.has(g.login.toLowerCase())).map((g, i) => ({ at: 0, n: g.n, kinds: new Set(['code']), u: { id: -2000 - i, name: g.login, github: g.login, avatar: g.avatar, external: true } }));
  return [...p.crew, ...extra].slice(0, Math.max(p.crew.length, size(p)));
}

function take(state) {
  if (state.config.samples && window.SAMPLE) { const x = SAMPLE(); state = { ...state, projects: [...state.projects, ...x.projects], users: [...state.users, ...x.users], contributions: [...state.contributions, ...x.contributions] }; }
  S = state;
  U = new Map(S.users.map(u => [u.id, { ...u, log: [], on: [] }]));
  P = S.projects.map(p => ({ ...p, color: COLORS[Math.abs(p.id) % 10], log: [], crew: [] }));
  const byId = new Map(P.map(p => [p.id, p])), given = new Map(S.projects.filter(p => p.sample).map(p => [p.id, p.crew]));
  for (const p of P) for (const c of given.get(p.id) || []) p.crew.push({ u: U.get(c.id), at: +new Date(c.first), last: +new Date(c.last), n: c.n, kinds: new Set(['code']) });
  for (const c of [...S.contributions].sort((a, b) => new Date(a.at) - new Date(b.at))) {
    const p = byId.get(c.project_id), u = U.get(c.user_id); if (!p || !u) continue;
    const e = { ...c, at: +new Date(c.at), p, u };
    p.log.push(e); u.log.push(e); if (p.sample) continue;
    const m = p.crew.find(x => x.u === u);
    if (m) { m.n++; m.last = e.at; m.kinds.add(e.kind); } else p.crew.push({ u, at: e.at, last: e.at, n: 1, kinds: new Set([e.kind]) });
  }
  for (const p of P) for (const c of p.crew) c.u.on.push({ p, n: c.n });
  const now = rank(P, METRICS.contributors.get), then = rank(P, p => crewAt(p, Date.now() - 7 * DAY));
  now.forEach((p, i) => { p.rank = i + 1; p.move = +new Date(p.created_at) > Date.now() - 7 * DAY ? null : then.indexOf(p) - i; });
}

/* ---- small pieces ---- */
const av = (u, size = '') => html`<span class="av ${size}" style="--c:${COLORS[Math.abs(u.id) * 7 % 10]}">${u.name.split(/\s+/).map(w => [...w][0]).slice(0, 2).join('').toUpperCase()}${link(u.avatar) && html`<img src="${u.avatar}" alt="" loading="lazy" onerror="this.remove()">`}</span>`;
/* each project gets its own mark: four quarter-tiles picked from its name */
function logo(p) {
  let h = 2166136261; for (const c of p.slug) h = Math.imul(h ^ c.codePointAt(0), 16777619) >>> 0;
  const t = ['M0 0H20A20 20 0 0 1 0 20Z', 'M20 0V20H0A20 20 0 0 1 20 0Z', 'M0 0H20V20Z', 'M10 2A8 8 0 1 1 9.9 2Z', 'M20 20H0V0A20 20 0 0 1 20 20Z', 'M0 10H20V20H0Z'];
  return html`<span class="logo" style="--c:${p.color}"><svg viewBox="0 0 40 40" aria-hidden="true">${[0, 1, 2, 3].map(i => html`<path transform="translate(${i % 2 * 20} ${(i >> 1) * 20})" fill="${(h >>> (i * 4 + 3)) & 1 ? '#0d1d47' : '#1d5be0'}" d="${t[(h >>> (i * 5)) % 6]}"/>`)}</svg></span>`;
}
const n = x => x == null ? '–' : x >= 1e4 ? (x / 1e3).toFixed(x < 1e5 ? 1 : 0) + 'k' : x.toLocaleString('en');
const s = (x, w) => `${n(x)} ${w}${x === 1 ? '' : 's'}`;
const ago = t => { const d = Math.floor((Date.now() - t) / DAY); return d < 1 ? 'today' : d < 2 ? 'yesterday' : d < 14 ? `${d} days ago` : d < 60 ? `${Math.round(d / 7)} weeks ago` : d < 700 ? `${Math.round(d / 30.4)} months ago` : `${Math.round(d / 365)} years ago`; };
const since = t => { const m = Math.round((Date.now() - new Date(t)) / 6e4); return m < 2 ? 'just now' : m < 90 ? `${m} minutes ago` : m < 2880 ? `${Math.round(m / 60)} hours ago` : ago(+new Date(t)); };
const tri = html`<svg viewBox="0 0 10 9" aria-hidden="true"><path d="M5 0l5 9H0z"/></svg>`;
const GH = html`<svg class="ghi" viewBox="0 0 20 20" aria-hidden="true"><circle cx="5" cy="4" r="2"/><circle cx="5" cy="16" r="2"/><circle cx="15" cy="6" r="2"/><path d="M5 6v8M15 8c0 4-10 2-10 6"/></svg>`;
const X = html`<button class="x" type="button" data-act="close" aria-label="Close"><svg viewBox="0 0 18 18" aria-hidden="true"><path d="M3 3l12 12M15 3L3 15"/></svg></button>`;
const weeks = p => Array.from({ length: WEEKS }, (_, i) => crewAt(p, Date.now() - (WEEKS - 1 - i) * 7 * DAY));
const tags = t => (t || '').split(',').map(x => x.trim()).filter(Boolean);
const T = $('#toast'); let tt; function toast(m) { const t = T, top = $('#modal').open ? $('#modal') : $('#sheet').open ? $('#sheet') : document.body; top.append(t); t.textContent = m; void t.offsetWidth; t.classList.add('on'); clearTimeout(tt); tt = setTimeout(() => t.classList.remove('on'), 4200); }

/* ---- the track ---- */
const LANES = 8;
function buildTrack() {
  const k = Math.min(LANES, Math.max(onTrack().length, 3));
  put($('#track'), html`${Array.from({ length: k }, (_, i) => html`<div class="lane" aria-hidden="true"><b>${i + 1}</b></div>`)}<div class="when" aria-hidden="true"></div>
  ${rank(onTrack(), METRICS[metric].get).map(p => html`<a class="run off" data-id="${p.id}" href="#p-${p.slug}"><span class="nm"><strong>${p.name}</strong><small><span class="ct">${p.category}</span>${p.featured && html`<span class="spot">Spotlight</span>`}${p.move === null ? html`<span class="mv">New</span>` : p.move ? html`<span class="mv ${p.move < 0 && 'dn'}">${tri}${Math.abs(p.move)} this week</span>` : ''}</small></span>
  <span class="go"><span class="trail" style="--c:${p.color}"><span class="avs">${faces(p).slice(0, 40).sort((a, b) => p.sample ? 0 : a.at - b.at).map((c, i) => html`<i style="--i:${i}" data-at="${c.at}">${av(c.u)}</i>`)}</span>${logo(p)}</span><span class="val"></span></span></a>`)}`);
  if (!P.length) $('#track').insertAdjacentHTML('beforeend', '<a class="run" href="#add" data-act="add" style="align-content:center"><span class="nm"><strong>Lane 1 is free</strong><small>Add the first project</small></span></a>');
}
function runTrack(t) {
  const get = t ? p => crewAt(p, t) : METRICS[metric].get, order = rank(onTrack(), get), max = Math.max(1, get(order[0] || { crew: [] })), people = !!t || metric === 'contributors';
  const lh = $('#track .lane')?.offsetHeight || 68;
  $('#track').classList.toggle('solid', !people);
  order.forEach((p, i) => {
    const el = $(`.run[data-id="${p.id}"]`), v = get(p); if (!el) return;
    el.classList.toggle('tight', (el.querySelector('.go').offsetWidth - 128) * (v / max) / Math.max(1, Math.min(v, 40)) < 27 && !p.sample);
    el.style.transform = `translateY(${Math.min(i, LANES) * lh}px)`;
    el.classList.toggle('off', i >= LANES || (!!t && !v));
    el.querySelector('.trail').style.setProperty('--f', v / max);
    el.querySelector('.val').textContent = n(v);
    el.setAttribute('aria-label', `${i + 1}. ${p.name}, ${n(v)} ${METRICS[t ? 'contributors' : metric].tab.toLowerCase()}`);
    const room = p.sample ? Math.max(0, Math.floor((el.querySelector('.go').offsetWidth - 128) * (v / max) / 40)) : 99;   // thousands of people: show the top ones that fit
    el.querySelectorAll('.avs i').forEach((a, k) => a.classList.toggle('in', k < room && (!t || p.sample || +a.dataset.at <= t)));
  });
}
function tabs() {
  put($('#metrics'), Object.entries(METRICS).map(([k, m]) => html`<button type="button" data-metric="${k}" aria-pressed="${k === metric}">${m.tab}</button>`));
  $('#note').textContent = NOTES[metric] + (S.config.samples && !ours() ? ' These are well-known GitHub projects shown as examples, not projects of this Discord. Numbers from 22 December 2026.' : '');
}
function stopRace() { clearTimeout(racing); racing = 0; $('#track').classList.remove('racing'); $('#replay span').textContent = 'Replay 12 weeks'; }
function race() {
  if (racing) { stopRace(); return runTrack(); }
  metric = 'contributors'; tabs();
  $('#track').classList.add('racing'); $('#replay span').textContent = 'Stop replay';
  let w = WEEKS;
  const step = () => {
    $('.when').textContent = w ? `${w} week${w > 1 ? 's' : ''} ago` : 'Today';
    runTrack(w ? Date.now() - w * 7 * DAY : 0);
    racing = setTimeout(w-- ? step : stopRace, w < 0 ? 1200 : 850);
  };
  step();
}

/* ---- directory ---- */
function shown() {
  const q = F.q.trim().toLowerCase();
  const hit = P.filter(p => (F.cat === 'All' || p.category === F.cat) && (!F.open || p.help) &&
    (!q || [p.name, p.tagline, p.stack, p.category, ...faces(p).map(c => c.u.name + ' ' + (c.u.username || c.u.github || ''))].join(' ').toLowerCase().includes(q)));
  return F.sort === 'new' ? hit.sort((a, b) => !!a.sample - !!b.sample || new Date(b.created_at) - new Date(a.created_at)) : rank(hit, METRICS[F.sort].get);
}
function list() {
  const el = $('#list'), old = new Map($$('#list .row').map(r => [r.dataset.id, r.getBoundingClientRect().top])), rows = shown();
  $('#count').textContent = s(rows.length, 'project');
  const cats = CATS.filter(c => P.some(p => p.category === c));
  put($('#cats'), ['All', ...cats].map(c => html`<button type="button" data-cat="${c}" aria-pressed="${c === F.cat}">${c}<span>${c === 'All' ? P.length : P.filter(p => p.category === c).length}</span></button>`));
  const third = ['commits', 'forks', 'growth'].includes(F.sort) ? F.sort : 'stars', lab = { stars: 'stars', commits: 'commits', forks: 'forks', growth: 'new, 30 days' }[third];
  put(el, rows.length ? rows.map((p, i) => {
    const w = weeks(p), m = Math.max(1, ...w);
    return html`<a class="row" data-id="${p.id}" href="#p-${p.slug}"><span class="rk">${i + 1}</span>${logo(p)}<span><strong>${p.name}</strong>${p.featured && html`<span class="need spot">Spotlight</span>`}${p.sample && html`<span class="eg">Example</span>`}${p.help && html`<span class="need">Needs help</span>`}<span class="tl">${p.tagline}</span></span>
    <span class="stack">${faces(p).slice(0, 5).map(c => av(c.u, 's'))}${size(p) > 5 && html`<span class="more">+${n(size(p) - 5)}</span>`}</span>
    <span class="spark" aria-hidden="true"><div>${w.map(x => html`<i style="height:${x / m * 100}%"></i>`)}</div><small>12 weeks</small></span>
    <span class="st"><b>${n(size(p))}</b><small>${size(p) === 1 ? 'person' : 'people'}</small></span><span class="st star"><b>${n(third === 'stars' ? p.stars : METRICS[third].get(p))}</b><small>${lab}</small></span></a>`;
  }) : P.length ? html`<div class="empty"><strong>No project matches these filters.</strong><button class="btn" type="button" data-act="clear">Clear filters</button></div>`
     : html`<div class="empty"><strong>No projects yet. The first one takes lane 1.</strong><button class="btn" type="button" data-act="add">Add a project</button></div>`);
  if (!calm) $$('#list .row').forEach(r => { const d = old.get(r.dataset.id) - r.getBoundingClientRect().top; if (d) r.animate([{ transform: `translateY(${d}px)` }, { transform: 'none' }], { duration: 480, easing: 'cubic-bezier(.3,.9,.3,1)' }); });
}

/* ---- people + feed ---- */
const recent = u => u.sample ? u.r90 : u.log.filter(e => e.at > Date.now() - 90 * DAY).length, nproj = u => u.on.length, did = u => s(recent(u), u.sample ? 'commit' : 'contribution');
function people() {
  const eg = S.config.samples && !ours(), top = [...U.values()].filter(u => eg || !u.sample).filter(recent).sort((a, b) => recent(b) - recent(a) || nproj(b) - nproj(a) || a.name.localeCompare(b.name));
  $('#people h2').textContent = eg ? 'Most active contributors' : 'Most active members';
  $('#people .lead').textContent = eg ? 'Last 90 days. Commits for the example projects.' : 'Counted over the last 90 days.';
  const pod = [1, 0, 2].filter(i => top[i]);
  put($('#podium'), top.length ? pod.map(i => { const u = top[i]; return html`<a href="#u-${u.username}">${av(u, i ? 'l' : 'xl')}<strong>${u.name}</strong><span class="step" style="--s:${[230, 180, 145][i]}px">${i + 1}<small>${did(u)}</small></span></a>`; }) : html`<p style="grid-column:1/-1;padding-bottom:48px">The podium is empty. Log a contribution to take the top step.</p>`);
  put($('#runners'), top.slice(3, 10).map((u, i) => html`<li><a href="#u-${u.username}"><span class="rk">${i + 4}</span>${av(u)}<span><strong>${u.name}</strong><small>${u.role || u.on.map(o => o.p.name).join(', ')}</small></span><span class="num" style="font-size:24px" aria-label="${did(u)}">${n(recent(u))}</span></a></li>`));
}
function feed() {
  const all = onTrack().flatMap(p => p.sample ? p.log.slice(-1) : p.log).sort((a, b) => b.at - a.at).slice(0, 7);
  put($('#feed'), all.length ? all.map(e => html`<li>${av(e.u)}<div><a href="#u-${e.u.username}">${e.u.name}</a> on <a href="#p-${e.p.slug}">${e.p.name}</a> <time>${ago(e.at)}</time><p>${e.note}</p></div></li>`) : html`<li style="display:block">Nothing logged yet.</li>`);
}
function account() {
  const bn = $('#notice'); bn.hidden = !S.config.notice; bn.textContent = S.config.notice || '';
  put($('#account'), html`${(S.admin || S.config.openAdmin) && html`<button class="btn line" type="button" data-act="admin">Admin</button>`}<button class="btn" type="button" data-act="add">Add project</button>${S.me ? html`<button class="me" type="button" data-act="me">${av(U.get(S.me) || { id: 0, name: '?' })}<span>${U.get(S.me)?.name}</span></button>` : html`<button class="btn line" type="button" data-act="signin">Sign in</button>`}`);
}

/* ---- sheets ---- */
const stat = (v, l) => html`<div><b>${v}</b><span>${l}</span></div>`;
const isAdmin = () => !!S.full;
const entry = (e, who) => html`<li><span>${e.note}</span><span class="meta">${who ? html`<a href="#u-${e.u.username}">${e.u.name}</a>` : html`<a href="#p-${e.p.slug}">${e.p.name}</a>`}<span>${KINDS[e.kind]}</span><span>${ago(e.at)}</span>${link(e.url) && html`<a href="${e.url}" target="_blank" rel="noopener nofollow">See the work</a>`}${e.confirmed && html`<span class="ok">Confirmed by owner</span>`}
  ${S.me && e.p.owner_id === S.me && !e.confirmed && e.user_id !== S.me && html`<button class="txt" type="button" data-act="confirm" data-id="${e.id}">Confirm</button>`}${S.me && (e.user_id === S.me || e.p.owner_id === S.me || isAdmin()) && html`<button class="txt" type="button" data-act="unlog" data-id="${e.id}">Remove</button>`}</span></li>`;
function projectSheet(p, fresh) {
  const w = weeks(p), m = Math.max(1, ...w), owner = U.get(p.owner_id), gh = p.repo && `https://github.com/${p.repo}`;
  const shot = link(p.image) || (gh && !window.DEMO_API && `https://opengraph.githubassets.com/1/${p.repo}`);
  const mine = S.me && (p.owner_id === S.me || isAdmin());
  return html`${X}<div class="cover" style="--c:${p.color}"><div class="top2">${logo(p)}<h2>${p.name}</h2></div><p>${p.tagline}</p>
  <div class="btns">${!p.sample && html`<button class="btn" type="button" data-act="contribute" data-slug="${p.slug}">Contribute</button>`}${gh && html`<a class="btn ${!p.sample && 'line'}" href="${gh}" target="_blank" rel="noopener">${GH} Go to GitHub</a>`}${link(p.site) && html`<a class="btn line" href="${p.site}" target="_blank" rel="noopener nofollow">Open website</a>`}</div></div>
  <div class="body">${p.sample && html`<p class="smp">This is a real GitHub project shown as an example. It is not a project of this Discord.</p>`}<div class="stats">${stat(p.rank, 'rank')}${stat(n(size(p)), size(p) === 1 ? 'contributor' : 'contributors')}${stat(n(p.stars), 'stars')}${stat(n(p.forks), 'forks')}${stat(n(p.commits30), 'commits, 30 days')}</div>
  ${p.help && html`<div class="helpbox"><h3>Help wanted</h3><p class="pre">${p.help}</p></div>`}
  ${shot && html`<img class="shot" src="${shot}" alt="Preview of ${p.name}" onerror="this.remove()">`}
  <div><h3>About</h3><p class="pre">${p.about || p.tagline}</p></div>
  ${tags(p.stack).length > 0 && html`<div><h3>Built with</h3><div class="tags">${tags(p.stack).map(t => html`<span>${t}</span>`)}</div></div>`}
  <div><h3>Contributors over 12 weeks</h3><div class="grow ${m > 999 && 'big'}">${w.map((x, i) => html`<div>${x > 0 && html`<b>${n(x)}</b>`}<i style="--i:${i};height:${x / m * 82}%"></i></div>`)}</div><div class="ends"><span>11 weeks ago</span><span>Today</span></div></div>
  <div><h3>${p.sample ? 'Some of the people behind it' : 'Who is on it'}</h3><div class="crew">${[...faces(p)].sort((a, b) => b.n - a.n || a.at - b.at).map(c => c.u.external
    ? html`<a href="https://github.com/${c.u.github}" target="_blank" rel="noopener">${av(c.u)}<span><strong>${c.u.name}</strong><small>Committed on GitHub</small><small>${s(c.n, 'commit')}</small></span></a>`
    : html`<a href="#u-${c.u.username}" class="${fresh && c.u.id === S.me && 'new'}">${av(c.u)}<span><strong>${c.u.name}</strong><small>${p.sample ? '@' + c.u.github : c.u.id === p.owner_id ? 'Owner' : c.u.role || [...c.kinds].map(k => KINDS[k]).join(', ')}</small><small>${s(c.n, unit(p))}, last ${ago(c.last)}</small></span></a>`)}</div></div>
  ${p.gh && html`<div><h3>On GitHub</h3><p class="meta2">${[p.gh.people != null && `${p.gh.people >= 100 ? '100+' : p.gh.people} ${p.gh.people === 1 ? 'person has' : 'people have'} committed code.`, `${s(p.gh.issues, 'open issue')} and pull requests.`, p.gh.pushed && `Last push ${ago(+new Date(p.gh.pushed))}.`, p.synced_at && `Checked ${since(p.synced_at)}.`].filter(Boolean).join(' ')}</p></div>`}
  <div><h3>${p.sample ? 'Latest commits' : 'Contribution log'}</h3><ul class="log">${[...p.log].reverse().slice(0, 30).map(e => entry(e, 1))}</ul></div>
  <p style="color:var(--dim)">${p.category} project${p.by ? ` by ${p.by}, created` : owner ? `, started by ${owner.name}` : ''} ${ago(+new Date(p.created_at))}.</p>
  ${mine && html`<div class="owner"><button class="btn" type="button" data-act="edit" data-slug="${p.slug}">Edit project</button><button class="btn line" type="button" data-act="delete" data-slug="${p.slug}">Delete project</button></div>`}</div>`;
}
function userSheet(u) {
  const ps = [...u.on].sort((a, b) => b.n - a.n), all = ps.reduce((a, o) => a + o.n, 0);
  return html`${X}<div class="cover" style="--c:${COLORS[Math.abs(u.id) * 7 % 10]}"><div class="top2">${av(u, 'xl')}<div><h2>${u.name}</h2><span>@${u.username}</span></div></div><p>${u.sample ? 'Open source contributor on GitHub, not a member of this Discord.' : u.role}</p>
  <div class="btns">${u.github && html`<a class="btn" href="https://github.com/${u.github}" target="_blank" rel="noopener">GitHub</a>`}${u.id === S.me && html`<button class="btn" type="button" data-act="profile">Edit profile</button><button class="btn line" type="button" data-act="signout">Sign out</button>`}</div></div>
  <div class="body"><div class="stats">${stat(ps.length, ps.length === 1 ? 'project' : 'projects')}${u.sample ? html`${stat(n(all), 'commits')}${stat(n(u.r90), 'commits, 90 days')}` : html`${stat(u.log.length, u.log.length === 1 ? 'contribution' : 'contributions')}${stat(u.log.filter(e => e.confirmed).length, 'confirmed')}${stat(P.filter(p => p.owner_id === u.id).length, 'started')}`}</div>
  ${u.bio && html`<div><h3>About</h3><p class="pre">${u.bio}</p></div>`}${tags(u.skills).length > 0 && html`<div><h3>Good at</h3><div class="tags">${tags(u.skills).map(t => html`<span>${t}</span>`)}</div></div>`}
  <div><h3>Projects</h3>${ps.length ? html`<div class="crew">${ps.map(({ p, n }) => html`<a href="#p-${p.slug}">${logo(p)}<span><strong>${p.name}</strong><small>${p.owner_id === u.id ? 'Owner, ' : ''}${s(n, unit(p))}</small></span></a>`)}</div>` : html`<p>Not on a project yet.</p>`}</div>
  ${u.log.length > 0 && html`<div><h3>${u.sample ? 'Latest commits' : 'Contribution log'}</h3><ul class="log">${[...u.log].reverse().slice(0, 20).map(e => entry(e))}</ul></div>`}</div>`;
}
const current = () => { if (location.hash === '#admin') return { admin: 1 }; const m = /^#([pu])-(.+)$/.exec(location.hash); if (!m) return null; return m[1] === 'p' ? { p: P.find(p => p.slug === m[2]) } : { u: [...U.values()].find(u => u.username === m[2]) }; };
function route(fresh) {
  const d = $('#sheet'), c = current();
  if (!c) { if (d.open) d.close(); return; }
  const y = fresh ? d.scrollTop : 0;
  if (c.admin) { if (!d.open) d.showModal(); put(d, adminSheet()); d.scrollTop = y; if (S.admin && !A) loadAdmin(); return; }
  put(d, c.p ? projectSheet(c.p, fresh === 'joined') : c.u ? userSheet(c.u) : html`${X}<div class="body"><h2>This page is gone</h2><p>The project or member was removed, or the link is wrong.</p></div>`);
  if (!d.open) d.showModal(); d.scrollTop = y;
}
$('#sheet').addEventListener('close', () => { if (current()) history.replaceState(null, '', '#home'); });
for (const id of ['#sheet', '#modal']) $(id).addEventListener('mousedown', e => { if (e.target === e.currentTarget && id === '#sheet') e.currentTarget.close(); });
addEventListener('hashchange', () => { if ($('#modal').open) $('#modal').close(); route(); });

/* ---- forms ---- */
let onSubmit;
function form(content, submit) { const d = $('#modal'); put(d, html`${X}<form novalidate>${content}</form>`); onSubmit = submit; if (!d.open) d.showModal(); d.scrollTop = 0; d.querySelector('input:not([type=radio]),textarea')?.focus(); }
const field = (id, label, v = '', o = {}) => html`<label class="f">${label}${o.area ? html`<textarea name="${id}" id="f-${id}" maxlength="${o.max || 1500}" placeholder="${o.ph}">${v}</textarea>` : html`<input name="${id}" id="f-${id}" type="${o.type || 'text'}" value="${v}" maxlength="${o.max || 200}" placeholder="${o.ph}" autocomplete="${o.ac || 'off'}" ${o.nocaps && new Html('autocapitalize="none" spellcheck="false"')}>`}${o.hint && html`<small>${o.hint}</small>`}</label>`;
const err = html`<p class="err" role="alert"></p>`;
$('#modal').addEventListener('submit', async e => {
  e.preventDefault(); const b = e.target.querySelector('[type=submit]'), out = e.target.querySelector('.err'); out.textContent = ''; b.disabled = true;
  try { await onSubmit(Object.fromEntries(new FormData(e.target))); } catch (x) { out.textContent = x.message; } finally { b.disabled = false; }
});
function signin(then, join) {
  const demo = !!window.DEMO_API, c = S.config;
  form(html`<h2>${join ? 'Create your account' : 'Sign in'}</h2>
  ${demo && html`<p>This is a preview, so there is no password. Your account stays in this browser.</p>`}
  ${c.discord && html`<a class="btn big discord" href="/api/auth/discord">Continue with Discord</a>`}
  ${(!c.discordOnly) && html`${join && field('name', 'Your name', '', { ac: 'name', max: 40 })}${field('username', 'Username', '', { ac: 'username', max: 20, nocaps: 1, hint: join && 'Letters, numbers, - and _' })}
  ${!demo && field('password', 'Password', '', { type: 'password', ac: join ? 'new-password' : 'current-password', hint: join && 'At least 8 characters' })}${err}
  <button class="btn big" type="submit">${join ? 'Create account' : 'Sign in'}</button><button class="txt" type="button" id="swap" ${!join && c.signups === false && 'hidden'}>${join ? 'I already have an account' : 'Create an account'}</button>`}`,
  async v => { await save(join ? 'signup' : 'login', 'POST', v); $('#modal').close(); toast(`Signed in as ${U.get(S.me).name}`); then?.(); });
  $('#swap')?.addEventListener('click', () => signin(then, !join));
}
let A = null, atab = 'overview', aq = '';
const need = (fn, join = true) => S.me ? fn() : signin(fn, join);
async function save(path, method, body, fresh) { take(await api(method, path, body)); A = null; draw(fresh || 'same'); }

function projectForm(p) {
  form(html`<h2>${p ? 'Edit project' : 'Add a project'}</h2>
  <label class="f">GitHub repository<span class="withbtn"><input name="repo" id="f-repo" value="${p?.repo}" placeholder="owner/name or full link" autocapitalize="none" spellcheck="false" maxlength="200"><button class="btn" type="button" id="fill">Fill in for me</button></span><small>Optional. Gives you live stars, forks and commits.</small></label>
  ${field('name', 'Name', p?.name, { max: 50 })}${field('tagline', 'What it does, in one line', p?.tagline, { max: 140 })}
  <div class="pair"><label class="f">Category<select name="category" id="f-category">${CATS.map(c => html`<option ${c === (p?.category || 'Web app') && 'selected'}>${c}</option>`)}</select></label>${field('stack', 'Built with', p?.stack, { ph: 'React, Python', max: 160 })}</div>
  ${field('help', 'What help do you need?', p?.help, { area: 1, max: 500, ph: 'A designer for the onboarding screens', hint: 'Leave empty if you are not looking for people.' })}
  ${field('about', 'More about it', p?.about, { area: 1 })}
  <div class="pair">${field('site', 'Website link', p?.site, { ph: 'https://' })}${field('image', 'Preview image link', p?.image, { ph: 'https://', hint: 'Without one, GitHub’s card is used.' })}</div>${err}
  <button class="btn big" type="submit">${p ? 'Save changes' : 'Add project'}</button>`,
  async v => { const before = new Set(P.map(x => x.slug)); await save(p ? `projects/${p.slug}` : 'projects', p ? 'PUT' : 'POST', v); $('#modal').close(); const made = p || P.find(x => !before.has(x.slug)); if (!made) return toast('Sent. An admin will check it before it appears.'); if (made) location.hash = 'p-' + made.slug; toast(p ? 'Changes saved' : `${made.name} added. It is on the board at rank ${made.rank}.`); });
  $('#fill').addEventListener('click', async e => {
    const out = $('#modal .err'), b = e.currentTarget; out.textContent = ''; b.disabled = true;
    try { const g = await api('GET', 'github?repo=' + encodeURIComponent($('#f-repo').value)); for (const k of ['repo', 'name', 'tagline', 'stack', 'site']) if (g[k] && (k === 'repo' || !$('#f-' + k).value)) $('#f-' + k).value = g[k]; toast('Filled in from GitHub'); }
    catch (x) { out.textContent = x.message; out.scrollIntoView({ block: 'nearest' }); } finally { b.disabled = false; }
  });
}
function contributeForm(p) {
  form(html`<h2>Contribute to ${p.name}</h2><p>Log something you already did. You appear on the project right away.</p>
  <fieldset class="kinds"><legend>What kind of help?</legend>${Object.entries(KINDS).map(([k, l], i) => html`<label><input type="radio" name="kind" value="${k}" ${!i && 'checked'}><span>${l}</span></label>`)}</fieldset>
  ${field('note', 'What did you do?', '', { max: 200, ph: 'Fixed the login bug on mobile' })}${field('url', 'Link to it', '', { ph: 'https://', hint: 'Optional. A pull request, design file or message helps the owner confirm it.' })}${err}
  <button class="btn big" type="submit">Log contribution</button>`,
  async v => {
    const isNew = !p.crew.some(c => c.u.id === S.me); await save(`projects/${p.slug}/contributions`, 'POST', v, isNew ? 'joined' : 'same'); $('#modal').close();
    const q = P.find(x => x.id === p.id); burst(q.color); toast(isNew ? `You are on ${q.name}, now with ${s(q.crew.length, 'contributor')}` : 'Contribution logged');
    if (isNew) $('#sheet .new')?.scrollIntoView({ block: 'center', behavior: calm ? 'auto' : 'smooth' });
  });
}
function profileForm() {
  const u = U.get(S.me);
  form(html`<h2>Edit profile</h2>${field('name', 'Name', u.name, { max: 40 })}${field('role', 'What you do', u.role, { max: 60, ph: 'Frontend developer' })}${field('skills', 'Good at', u.skills, { max: 160, ph: 'React, Figma, writing' })}${field('github', 'GitHub username', u.github, { max: 39, nocaps: 1 })}${field('bio', 'About you', u.bio, { area: 1, max: 400 })}${err}<button class="btn big" type="submit">Save profile</button>`,
  async v => { await save('me', 'PUT', v); $('#modal').close(); toast('Profile saved'); });
}
function burst(c) {
  if (calm) return; const host = $('#sheet').open ? $('#sheet') : document.body;
  for (let i = 0; i < 26; i++) {
    const b = document.createElement('i'), a = Math.random() * 6.28, r = 120 + Math.random() * 240; b.className = 'bit';
    b.style.cssText = `left:${innerWidth / 2}px;top:${innerHeight / 2.4}px;background:${['#1d5be0', '#ffd23f', c][i % 3]};border-radius:${i % 2 ? '50%' : '2px'}`; host.append(b);
    b.animate([{ transform: 'none' }, { transform: `translate(${Math.cos(a) * r}px,${Math.sin(a) * r}px) rotate(${r}deg)`, offset: .5, easing: 'ease-in' }, { transform: `translate(${Math.cos(a) * r * 1.1}px,${Math.sin(a) * r + 420}px) rotate(${r * 3}deg)`, opacity: 0 }], { duration: 1500, easing: 'cubic-bezier(.1,.8,.4,1)' }).onfinish = () => b.remove();
  }
}

/* ---- admin panel ---- */
async function loadAdmin() { try { A = await api('GET', 'admin'); } catch (x) { return toast(x.message); } if (location.hash === '#admin') put($('#sheet'), adminSheet()); }
/* admin calls answer with fresh panel data; the public page is then reloaded behind it */
async function tell(path, method, body, say) { const r = A = await api(method, path, body); take(await api('GET', 'state')); draw('same'); if (say) toast(say); return r; }
async function mod(path, method, say) { await api(method, path, method === 'POST' ? {} : undefined); A = await api('GET', 'admin'); take(await api('GET', 'state')); draw('same'); toast(say); }
const SYNC = { missing: 'Repository not found or private', limit: 'GitHub limit reached, will retry', token: 'GitHub token is not valid', down: 'GitHub did not answer, will retry' };
const toggle = (k, t, d) => html`<button class="tog" type="button" role="switch" aria-checked="${A.settings[k]}" data-act="set" data-key="${k}"><span><b>${t}</b><small>${d}</small></span><i></i></button>`;
const abtn = (act, id, label, o = {}) => html`<button class="btn line sm" type="button" data-act="${act}" data-id="${id}" ${o.key && html`data-key="${o.key}" data-v="${o.v ? 1 : 0}"`} ${o.ask && html`data-ask="${o.ask}"`}>${label}</button>`;
function adminSheet() {
  if (!S.admin) return html`${X}<div class="body"><h2>Admins only</h2><p>${S.config.openAdmin ? 'The panel is open to every member for testing. Sign in to use it.' : 'Sign in with an admin account to open this page.'}</p>${!S.me && html`<button class="btn" type="button" data-act="admin" style="justify-self:start">Sign in</button>`}</div>`;
  if (!A) return html`${X}<div class="body"><h2>Admin</h2><p>Loading…</p></div>`;
  const bad = A.projects.filter(p => p.sync_error), tabs = { overview: 'Overview', projects: `Projects ${A.projects.length}`, members: `Members ${A.users.length}`, review: `To confirm ${A.waiting.length}` };
  const find = html`<input id="a-q" type="search" value="${aq}" placeholder="Find by name" aria-label="Find by name">`, none = t => html`<div class="empty">${t}</div>`;
  return html`${X}<div class="adm"><h2>Admin</h2><div class="chips" role="group" aria-label="Section">${Object.entries(tabs).map(([k, l]) => html`<button type="button" data-act="atab" data-tab="${k}" aria-pressed="${k === atab}">${l}</button>`)}</div>
  ${A.open && html`<p class="helpbox">${A.full ? `Every member can open this panel for testing until ${new Date(A.openUntil).toLocaleDateString('en', { day: 'numeric', month: 'long' })}. They cannot delete, block or reset anything.` : 'Test mode: you can use every switch here. Deleting, blocking and passwords are kept for real admins.'}</p>`}
  ${atab === 'overview' && html`<div class="togs">${A.full && A.open && toggle('openAdmin', 'Open this panel to everyone', 'For testing only. Turn it off when you are done.')}${toggle('samples', 'Show sample data', 'Well-known GitHub projects that fill the page as examples. Turning this off never touches your own data.')}${toggle('signups', 'Allow new accounts', 'Turn off to stop new people from registering. Members can still sign in.')}${toggle('review', 'Check new projects first', 'New projects stay hidden until an admin shows them.')}</div>
  <div><h3>Announcement</h3><p class="meta2">A yellow strip at the top of the site. Leave it empty to remove it.</p><div class="withbtn"><input id="a-notice" maxlength="160" value="${A.settings.notice}" placeholder="Hack night this Friday at 20:00" aria-label="Announcement"><button class="btn" type="button" data-act="notice">Save</button></div></div>
  <div><h3>GitHub</h3><p>${`Every repository is checked again after ${A.github.minutes / 60} ${A.github.minutes === 60 ? 'hour' : 'hours'} when someone is on the site, and at least once a day.`}</p>${!A.github.token && html`<p class="helpbox">No GitHub token is set, so GitHub allows only 60 requests an hour. Add GITHUB_TOKEN on the server to check every hour.</p>`}${bad.length ? html`<p class="err">${s(bad.length, 'project')} could not be checked: ${bad.map(p => p.name).join(', ')}.</p>` : A.projects.some(p => p.repo) && html`<p class="ok">All repositories answered.</p>`}</div>
  <div><h3>Admin history</h3>${A.log.length ? html`<ul class="log">${A.log.map(l => html`<li><span>${l.what}</span><span class="meta">${l.who}<span>${since(l.at)}</span></span></li>`)}</ul>` : html`<p class="meta2">Nothing yet.</p>`}</div>`}
  ${atab === 'projects' && html`${find}<div class="alist">${A.projects.length ? A.projects.map(p => html`<div class="arow" data-find="${p.name.toLowerCase()}"><div><b>${p.name}</b>${p.hidden && html`<span class="need">Hidden</span>`}${p.featured && html`<span class="need">Spotlight</span>`}<small>${p.repo ? `${p.repo}, ${p.sync_error ? SYNC[p.sync_error] : p.synced_at ? 'checked ' + since(p.synced_at) : 'not checked yet'}` : 'No GitHub repository'}</small></div><div class="abtns">${abtn('proj', p.slug, p.hidden ? 'Show' : 'Hide', { key: 'hidden', v: !p.hidden })}${abtn('proj', p.slug, p.featured ? 'End spotlight' : 'Spotlight', { key: 'featured', v: !p.featured })}${p.repo && abtn('resync', p.slug, 'Check GitHub')}${A.full && abtn('adelete', p.slug, 'Delete')}</div></div>`) : none('No real projects yet. Example projects are not listed here.')}</div>`}
  ${atab === 'members' && html`${find}<div class="alist">${A.users.map(u => html`<div class="arow" data-find="${(u.name + ' ' + u.username).toLowerCase()}"><div><b>${u.name}</b>${u.owner ? html`<span class="need">Owner</span>` : u.is_admin && html`<span class="need">Admin</span>`}${u.banned && html`<span class="need">Blocked</span>`}<small>@${u.username}, ${s(u.n, 'contribution')}, joined ${ago(+new Date(u.created_at))}</small></div><div class="abtns">${A.full && u.id !== S.me && !u.owner && (A.owner || !u.is_admin) && html`${A.owner && !u.banned && abtn('user', u.id, u.is_admin ? 'Remove admin' : 'Make admin', { key: 'admin', v: !u.is_admin, ask: u.is_admin ? '' : 'Click again to confirm' })}${u.has_pass && abtn('reset', u.id, 'Reset password')}${abtn('user', u.id, u.banned ? 'Unblock' : 'Block', { key: 'banned', v: !u.banned, ask: u.banned ? '' : 'Click again to block' })}`}</div></div>`)}</div>`}
  ${atab === 'review' && html`<p class="meta2">These already count in the ranking. Confirm the real ones and remove spam.</p><div class="alist">${A.waiting.length ? A.waiting.map(c => html`<div class="arow"><div><b>${c.note}</b><small>${c.person} on ${c.project}, ${KINDS[c.kind]}, ${ago(+new Date(c.at))}${link(c.url) && html` <a href="${c.url}" target="_blank" rel="noopener nofollow">See the work</a>`}</small></div><div class="abtns">${A.full ? html`${abtn('aconfirm', c.id, 'Confirm')}${abtn('aremove', c.id, 'Remove')}` : ''}</div></div>`) : none('Nothing to confirm.')}</div>`}</div>`;
}
$('#sheet').addEventListener('input', e => { if (e.target.id !== 'a-q') return; aq = e.target.value; const v = aq.trim().toLowerCase(); $$('#sheet .arow').forEach(r => r.hidden = !r.dataset.find.includes(v)); });

/* ---- actions ---- */
const sure = (b, say = 'Click again to remove') => { if (b.dataset.sure) return true; b.dataset.sure = 1; b.textContent = say; b.classList.contains('btn') && b.classList.replace('line', 'danger'); return false; };
const ACT = {
  close: b => b.closest('dialog').close(), signin: () => signin(null, false), add: () => need(() => projectForm()),
  me: () => { location.hash = 'u-' + U.get(S.me).username; }, profile: profileForm,
  signout: async () => { await save('logout', 'POST', {}); $('#sheet').close(); toast('Signed out'); },
  contribute: b => { const p = P.find(p => p.slug === b.dataset.slug); if (p.sample) return toast('This is an example project. Pick a member\'s project, or add your own.'); need(() => contributeForm(p)); },
  admin: () => need(() => { A = null; if (location.hash === '#admin') route(); else location.hash = 'admin'; }, false),
  atab: b => { atab = b.dataset.tab; aq = ''; put($('#sheet'), adminSheet()); $('#sheet').scrollTop = 0; $(`#sheet [data-tab=${atab}]`).focus(); },
  set: b => tell('admin/settings', 'PUT', { [b.dataset.key]: b.getAttribute('aria-checked') !== 'true' }, 'Saved'),
  notice: () => tell('admin/settings', 'PUT', { notice: $('#a-notice').value }, $('#a-notice').value.trim() ? 'Announcement is live' : 'Announcement removed'),
  proj: b => tell('admin/projects/' + b.dataset.id, 'PUT', { [b.dataset.key]: b.dataset.v === '1' }, 'Saved'),
  resync: async b => { b.disabled = true; b.textContent = 'Checking'; await tell(`admin/projects/${b.dataset.id}/sync`, 'POST', {}, 'Checked GitHub'); },
  user: b => { if (b.dataset.ask && !sure(b, b.dataset.ask)) return; return tell('admin/users/' + b.dataset.id, 'PUT', { [b.dataset.key]: b.dataset.v === '1' }, 'Saved'); },
  reset: async b => { if (!sure(b, 'Click again to reset')) return; const r = await tell(`admin/users/${b.dataset.id}/reset`, 'POST', {}); form(html`<h2>New password for ${r.username}</h2><p>Send it to them privately. It is shown only once.</p><p class="pw">${r.password}</p><button class="btn big" type="submit">Done</button>`, () => $('#modal').close()); },
  aconfirm: b => mod(`contributions/${b.dataset.id}/confirm`, 'POST', 'Confirmed'),
  aremove: b => { if (sure(b)) return mod('contributions/' + b.dataset.id, 'DELETE', 'Removed'); },
  adelete: b => { if (sure(b, 'Click again to delete')) return mod('projects/' + b.dataset.id, 'DELETE', 'Project deleted'); },
  edit: b => projectForm(P.find(p => p.slug === b.dataset.slug)),
  delete: async b => { if (!sure(b)) return; await save('projects/' + b.dataset.slug, 'DELETE'); $('#sheet').close(); toast('Project deleted'); },
  confirm: async b => { await save(`contributions/${b.dataset.id}/confirm`, 'POST', {}); toast('Confirmed'); },
  unlog: async b => { if (!sure(b)) return; await save('contributions/' + b.dataset.id, 'DELETE'); toast('Contribution removed'); },
  clear: () => { Object.assign(F, { q: '', cat: 'All', open: false }); $('#q').value = ''; $('#open').checked = false; list(); },
};
document.addEventListener('click', async e => {
  const b = e.target.closest('[data-act],[data-metric],[data-cat]'); if (!b) return;
  if (b.dataset.metric) { stopRace(); metric = b.dataset.metric; tabs(); runTrack(); return $(`[data-metric=${metric}]`).focus(); }
  if (b.dataset.cat) { F.cat = b.dataset.cat; list(); return $(`[data-cat="${F.cat}"]`)?.focus(); }
  if (b.tagName === 'A') e.preventDefault();
  try { await ACT[b.dataset.act](b); } catch (x) { toast(x.message); }
});
$('#replay').addEventListener('click', race);
$('#q').addEventListener('input', e => { F.q = e.target.value; list(); });
$('#open').addEventListener('change', e => { F.open = e.target.checked; list(); });
$('#sort').addEventListener('change', e => { F.sort = e.target.value; list(); });
put($('#sort'), [...Object.entries(METRICS).map(([k, m]) => html`<option value="${k}">${m.sort}</option>`), html`<option value="new">Newest</option>`]);
const ro = new ResizeObserver(() => { if (!racing && P.length) runTrack(); }); ro.observe(document.body);
addEventListener('claude:export', e => e.detail.setRows('#list', shown().map((p, i) => ({ Rank: i + 1, Project: p.name, About: p.tagline, Category: p.category, Contributors: size(p), Stars: p.stars, Forks: p.forks, 'Commits (30 days)': p.commits30, 'Help wanted': p.help }))));

function draw(fresh) {
  stopRace(); account(); tabs(); if (!CATS.includes(F.cat) || !P.some(p => p.category === F.cat)) F.cat = 'All'; buildTrack(); void $('#track').offsetWidth;
  requestAnimationFrame(() => runTrack()); list(); people(); feed(); route(fresh);
}
/* ask the server to re-check any repository that is due, then show the new numbers */
async function fresh() {
  if (document.hidden || document.body.classList.contains('playing')) return;
  try { const r = await api('GET', 'sync'); if (r.synced && !racing && !document.querySelector('dialog[open]')) { take(await api('GET', 'state')); draw('same'); } } catch {}
}
(async () => {
  try { take(await api('GET', 'state')); draw(); fresh(); setInterval(fresh, 6e5); if (/[?&]e=/.test(location.search)) toast(new URLSearchParams(location.search).get('e') === 'guild' ? 'Join our Discord server first, then sign in' : /blocked/.test(location.search) ? 'This account is blocked. Ask an admin.' : /closed/.test(location.search) ? 'New accounts are closed right now.' : 'Discord sign-in did not finish. Try again.'); }
  catch (x) { account(); tabs(); $('#count').textContent = ''; put($('#list'), html`<div class="empty"><strong>${x.message}</strong><button class="btn" type="button" onclick="location.reload()">Reload</button></div>`); }
})();
}
