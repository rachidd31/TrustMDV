/* Preview only: an in-browser stand-in for the API. The live site never loads this. Everyone who signs in here is the owner. */
{
const KEY = 'trustmdv-preview-2', now = () => new Date().toISOString();
const slug = t => t.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
let D; try { D = JSON.parse(localStorage.getItem(KEY)); } catch {}
if (!D?.set) D = { me: null, seq: 0, set: { samples: true, signups: true, review: false, notice: '' }, projects: [], users: [], contributions: [], log: [] };
const keep = () => { try { localStorage.setItem(KEY, JSON.stringify(D)); } catch {} };
const out = extra => { keep(); const hid = new Set(D.projects.filter(p => p.hidden).map(p => p.id)), ban = new Set(D.users.filter(u => u.banned).map(u => u.id)); return structuredClone({ me: D.me, admin: !!D.me, full: !!D.me, config: { openAdmin: true, samples: D.set.samples, signups: D.set.signups, notice: D.set.notice }, projects: D.projects.filter(p => !p.hidden), users: D.users.filter(u => !ban.has(u.id)), contributions: D.contributions.filter(c => !hid.has(c.project_id) && !ban.has(c.user_id)), ...extra }); };
const bad = m => { throw new Error(m); }, user = id => D.users.find(u => u.id == id);
const log = what => D.log.unshift({ who: user(D.me).username, what, at: now() });
const allP = () => [...D.projects, ...SAMPLE().projects];
const panel = extra => { keep(); return structuredClone({ settings: D.set, owner: true, full: true, open: false, github: { token: true, minutes: 60 }, projects: [...D.projects].reverse(), users: D.users.map(u => ({ ...u, owner: u.id === D.me, is_admin: !!u.is_admin, banned: !!u.banned, has_pass: true, n: D.contributions.filter(c => c.user_id === u.id).length })).reverse(), waiting: D.contributions.filter(c => !c.confirmed).map(c => ({ ...c, project: allP().find(p => p.id === c.project_id)?.name, person: user(c.user_id)?.name })).reverse(), log: D.log.slice(0, 15), ...extra }); };
window.DEMO_API = async (method, path, b = {}) => {
  const [a, id, sub, act] = path.split('?')[0].split('/'), me = D.me;
  if (a === 'state') return out();
  if (a === 'sync') return { synced: 0 };
  if (a === 'github') bad('GitHub lookup works on the live site. In this preview, type the details in.');
  if (a === 'signup') { if (!D.set.signups) bad('New accounts are closed right now. Ask an admin.'); const username = (b.username || '').toLowerCase().trim(); if (!/^[a-z0-9_-]{2,20}$/.test(username)) bad('Usernames are 2 to 20 letters, numbers, - or _.'); if (D.users.some(u => u.username === username)) bad('That username is taken.'); D.me = ++D.seq; D.users.push({ id: D.me, username, name: b.name?.trim() || username, role: '', bio: '', skills: '', github: '', created_at: now() }); return out(); }
  if (a === 'login') { const u = D.users.find(u => u.username === (b.username || '').toLowerCase().trim()); if (!u) bad('No account with that username. Create one instead.'); if (u.banned) bad('This account is blocked. Ask an admin.'); D.me = u.id; return out(); }
  if (a === 'logout') { D.me = null; return out(); }
  if (!me) bad('Sign in first.');
  if (a === 'admin') {
    if (id === 'settings') { for (const k in b) { D.set[k] = b[k]; log({ samples: `Turned sample data ${b[k] ? 'on' : 'off'}`, signups: `${b[k] ? 'Opened' : 'Closed'} new accounts`, review: `Turned project review ${b[k] ? 'on' : 'off'}`, notice: b[k] ? 'Changed the announcement' : 'Removed the announcement' }[k]); } }
    if (id === 'projects') { const p = D.projects.find(p => p.slug === sub); if (act) bad('GitHub checks run on the live site only.'); Object.assign(p, b); log('hidden' in b ? `${b.hidden ? 'Hid' : 'Showed'} project ${p.name}` : `${b.featured ? 'Put' : 'Took'} ${p.name} ${b.featured ? 'in' : 'out of'} the spotlight`); }
    if (id === 'users') { const u = user(sub); if (act) { log('Reset the password of ' + u.username); return panel({ username: u.username, password: 'preview-only' }); } if ('admin' in b) { u.is_admin = b.admin; log(`${b.admin ? 'Made' : 'Removed'} ${u.username} ${b.admin ? 'an admin' : 'as admin'}`); } else { u.banned = b.banned; log(`${b.banned ? 'Blocked' : 'Unblocked'} ${u.username}`); } }
    return panel();
  }
  if (a === 'me') { if (!b.name?.trim()) bad('Add your name.'); Object.assign(user(me), b); return out(); }
  if (a === 'contributions') { if (id < 0) bad('This is example data. Turn it off in the admin panel.'); if (sub) D.contributions.find(c => c.id == id).confirmed = true; else D.contributions = D.contributions.filter(c => c.id != id); return out(); }
  const p = allP().find(p => p.slug === id);
  if (sub) { if (!b.note?.trim()) bad('Say what you did in a few words.'); if (b.url && !/^https:\/\//.test(b.url)) bad('Links must start with https://'); D.contributions.push({ id: ++D.seq, project_id: p.id, user_id: me, kind: b.kind, note: b.note.trim(), url: b.url, confirmed: p.owner_id === me, at: now() }); return out(); }
  if (p?.sample) bad('This is an example project. Turn sample data off in the admin panel instead.');
  if (method === 'DELETE') { D.projects = D.projects.filter(x => x !== p); D.contributions = D.contributions.filter(c => c.project_id !== p.id); return out(); }
  if (!b.name?.trim()) bad('Give the project a name.'); if (!b.tagline?.trim()) bad('Add one line on what it does.');
  for (const k of ['site', 'image']) if (b[k] && !/^https:\/\//.test(b[k])) bad('Links must start with https://');
  b.repo = (b.repo || '').replace(/^https?:\/\/github\.com\//, '').replace(/\/$/, ''); if (b.repo && !/^[\w.-]+\/[\w.-]+$/.test(b.repo)) bad('Write the repository as owner/name.');
  if (p) { Object.assign(p, b); return out(); }
  let sl = slug(b.name) || 'project'; if (allP().some(x => x.slug === sl)) sl += '-' + (D.seq + 1);
  const np = { id: ++D.seq, slug: sl, stars: null, forks: null, commits30: null, ...b, owner_id: me, created_at: now() }; D.projects.push(np);
  D.contributions.push({ id: ++D.seq, project_id: np.id, user_id: me, kind: 'other', note: 'Started the project', url: '', confirmed: true, at: np.created_at }); return out();
};
}
