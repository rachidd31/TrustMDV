// One function serves every /api/* route (see vercel.json). Reading is public; writing needs a session.
import { randomBytes, scrypt, timingSafeEqual, createHash } from 'node:crypto';
import { promisify } from 'node:util';
import { q, LOCAL } from '../lib/db.js';
import { parseRepo, repoInfo } from '../lib/github.js';

const kdf = promisify(scrypt), sha = s => createHash('sha256').update(s).digest('hex');
const CATS = ['AI', 'Web app', 'Mobile', 'Dev tool', 'Game', 'Bot', 'Data', 'Learning', 'Other'];
const KINDS = ['code', 'design', 'docs', 'testing', 'idea', 'other'];
const env = process.env, SESSION_DAYS = 60;
const discordOn = () => !!(env.DISCORD_CLIENT_ID && env.DISCORD_CLIENT_SECRET);
const discordOnly = () => discordOn() && env.DISCORD_ONLY === '1';
class Fail extends Error { constructor(status, msg) { super(msg); this.status = status; } }
const fail = (status, msg) => { throw new Fail(status, msg); };

/* ---- input checks ---- */
const text = (v, max) => String(v ?? '').replace(/[\u0000-\u0009\u000b-\u001f\u007f]/g, ' ').trim().slice(0, max);
function url(v) {
  const t = text(v, 500); if (!t) return '';
  try { const u = new URL(t); if (u.protocol === 'https:') return u.href; } catch {}
  fail(400, 'Links must start with https://');
}
const slugify = t => t.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 50) || 'project';

async function limit(key, max, minutes) {
  await q(`delete from attempts where at < now() - interval '1 day'`);
  const [{ n }] = await q(`select count(*)::int n from attempts where key=$1 and at > now() - make_interval(mins => $2::int)`, [key, minutes]);
  if (n >= max) fail(429, 'Too many tries. Wait a few minutes and try again.');
  await q('insert into attempts(key) values($1)', [key]);
}

/* ---- passwords, cookies, sessions ---- */
async function hash(pw, salt = randomBytes(16).toString('hex')) { return salt + ':' + (await kdf(pw, salt, 64)).toString('hex'); }
async function matches(pw, stored) {
  const good = stored || 'x:' + '0'.repeat(128), mine = await hash(pw, good.split(':')[0]);
  return timingSafeEqual(Buffer.from(mine.split(':')[1], 'hex'), Buffer.from(good.split(':')[1], 'hex')) && !!stored;
}
const secure = req => (req.headers['x-forwarded-proto'] || '').startsWith('https') ? '; Secure' : '';
const cookie = (req, name) => (req.headers.cookie || '').split(/;\s*/).find(c => c.startsWith(name + '='))?.slice(name.length + 1);
async function startSession(req, res, userId) {
  const token = randomBytes(32).toString('base64url');
  await q('delete from sessions where expires_at < now()');
  await q(`insert into sessions values($1,$2,now() + make_interval(days => $3::int))`, [sha(token), userId, SESSION_DAYS]);
  res.appendHeader('set-cookie', `mdv=${token}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${SESSION_DAYS * 86400}${secure(req)}`);
}
async function whoami(req) {
  const t = cookie(req, 'mdv'); if (!t) return null;
  return (await q('select u.id, u.username, u.discord_id, u.is_admin from sessions s join users u on u.id=s.user_id where not u.banned and s.token_hash=$1 and s.expires_at > now()', [sha(t)]))[0] || null;
}
// ADMIN_DISCORD_IDS is safest. ADMIN_USERNAMES matches whoever holds that username, so create those accounts first.
const inList = (v, id) => !!id && (v || '').split(',').map(x => x.trim().toLowerCase()).includes(String(id).toLowerCase());
// Owners come from the settings on the server and cannot be blocked. Owners can make other members admins in the panel.
const isOwner = me => !!me && (inList(env.ADMIN_DISCORD_IDS, me.discord_id) || inList(env.ADMIN_USERNAMES, me.username) || (LOCAL && me.id === 1));
const isAdmin = me => !!me && (isOwner(me) || me.is_admin);
// TEMPORARY, for testing: every signed-in member may open the panel and use the switches that can be undone.
// They cannot delete, block, reset passwords or choose admins. Ends by itself on this date, or when an admin turns it off.
const OPEN_ADMIN_UNTIL = '2026-12-29T00:00:00Z';
const panelOpen = set => set.openAdmin && Date.now() < Date.parse(OPEN_ADMIN_UNTIL);

/* ---- shared reads + sync ---- */
async function state(me) {
  const [set, projects, users, contributions] = await Promise.all([
    settings(),
    q('select id,slug,name,tagline,about,category,stack,help,repo,site,image,owner_id,stars,forks,commits30,gh,synced_at,featured,created_at from projects where not hidden'),
    q('select id,username,name,avatar,role,bio,skills,github from users where not banned'),
    q('select c.id,c.project_id,c.user_id,c.kind,c.note,c.url,c.confirmed,c.at from contributions c join projects p on p.id=c.project_id join users u on u.id=c.user_id where not p.hidden and not u.banned')]);
  return { me: me?.id ?? null, admin: isAdmin(me) || (!!me && panelOpen(set)), full: isAdmin(me), config: { openAdmin: panelOpen(set), discord: discordOn(), discordOnly: discordOnly(), samples: set.samples, signups: set.signups, notice: set.notice }, projects, users, contributions };
}
/* GitHub refresh. tried_at claims a row, so many visitors at once cause one request, not many. */
const FRESH_MINUTES = () => env.GITHUB_TOKEN ? 60 : 360; // without a token GitHub allows only 60 requests an hour
async function sync(p) {
  const g = await repoInfo(p.repo).catch(() => ({ error: 'down' }));
  if (g.error) await q('update projects set tried_at=now(), sync_error=$2 where id=$1 and repo=$3', [p.id, g.error, p.repo]); // keep the last good numbers
  else await q(`update projects set stars=$1, forks=$2, commits30=coalesce($3,commits30), gh=$4::jsonb, sync_error='', synced_at=now(), tried_at=now() where id=$5 and repo=$6`, [g.stars, g.forks, g.commits30, JSON.stringify(g.gh), p.id, p.repo]);
}
async function syncStale(max) {
  const due = await q(`update projects set tried_at=now() where id in (select id from projects where repo<>'' and not hidden and (tried_at is null or tried_at < now() - make_interval(mins => $1::int)) order by tried_at nulls first limit $2 for update skip locked) returning id,repo`, [FRESH_MINUTES(), max]);
  await Promise.all(due.map(sync));
  return { synced: due.length };
}

/* ---- settings ---- */
const DEFAULTS = { samples: true, signups: true, review: false, notice: '', openAdmin: true };
async function settings() {
  const o = { ...DEFAULTS };
  for (const r of await q('select key,value from settings')) if (r.key in o) o[r.key] = JSON.parse(r.value);
  return o;
}

async function projectInput(b) {
  const p = { name: text(b.name, 50), tagline: text(b.tagline, 140), about: text(b.about, 1500), category: CATS.includes(b.category) ? b.category : 'Other', stack: text(b.stack, 160), help: text(b.help, 500), site: url(b.site), image: url(b.image), repo: '' };
  if (!p.name) fail(400, 'Give the project a name.');
  if (!p.tagline) fail(400, 'Add one line on what it does.');
  if (text(b.repo, 200)) p.repo = parseRepo(b.repo) || fail(400, 'Write the repository as owner/name.');
  return p;
}
const COLS = ['name', 'tagline', 'about', 'category', 'stack', 'help', 'site', 'image', 'repo'];

/* ---- Discord sign-in ---- */
const origin = req => env.SITE_URL?.replace(/\/$/, '') || `${secure(req) ? 'https' : 'http'}://${req.headers.host}`;
const go = (res, to) => { res.statusCode = 302; res.setHeader('location', to); res.end(); };
async function discord(req, res, step, params) {
  if (!discordOn()) fail(404, 'Discord sign-in is not set up.');
  const redirect_uri = origin(req) + '/api/auth/callback', guild = env.DISCORD_GUILD_ID;
  if (step === 'discord') {
    const st = randomBytes(16).toString('hex');
    res.appendHeader('set-cookie', `mdv_st=${st}; Path=/api/auth; HttpOnly; SameSite=Lax; Max-Age=600${secure(req)}`);
    return go(res, 'https://discord.com/oauth2/authorize?' + new URLSearchParams({ client_id: env.DISCORD_CLIENT_ID, response_type: 'code', scope: guild ? 'identify guilds' : 'identify', state: st, redirect_uri }));
  }
  const st = cookie(req, 'mdv_st');
  if (!st || st !== params.get('state') || !params.get('code')) return go(res, '/?e=discord');
  const call = (path, opt) => fetch('https://discord.com/api/v10' + path, { ...opt, signal: AbortSignal.timeout(8000) }).then(r => r.ok ? r.json() : Promise.reject(new Error('discord ' + r.status)));
  let u;
  try {
    const t = await call('/oauth2/token', { method: 'POST', body: new URLSearchParams({ client_id: env.DISCORD_CLIENT_ID, client_secret: env.DISCORD_CLIENT_SECRET, grant_type: 'authorization_code', code: params.get('code'), redirect_uri }) });
    const headers = { authorization: `Bearer ${t.access_token}` };
    if (guild && !(await call('/users/@me/guilds', { headers })).some(g => g.id === guild)) return go(res, '/?e=guild');
    u = await call('/users/@me', { headers });
  } catch (e) { console.error(e); return go(res, '/?e=discord'); }
  const avatar = u.avatar ? `https://cdn.discordapp.com/avatars/${u.id}/${u.avatar}.png?size=128` : '';
  let [row] = await q('update users set avatar=$2 where discord_id=$1 returning id,banned', [u.id, avatar]);
  if (row?.banned) return go(res, '/?e=blocked');
  if (!row) {
    if (!(await settings()).signups) return go(res, '/?e=closed');
    const base = (u.username || '').toLowerCase().replace(/[^a-z0-9_-]/g, '').slice(0, 14).padEnd(2, '0');
    for (let i = 0; !row && i < 6; i++) [row] = await q('insert into users(username,name,discord_id,avatar) values($1,$2,$3,$4) on conflict(username) do nothing returning id', [i ? base + randomBytes(2).toString('hex') : base, text(u.global_name || u.username, 40) || base, u.id, avatar]);
    if (!row) return go(res, '/?e=discord');
  }
  await startSession(req, res, row.id);
  go(res, '/');
}

/* ---- admin panel ---- */
const note = (me, what) => q('insert into admin_log(who,what) values($1,$2)', [me.username, what]);
async function panel(me) {
  const [set, projects, users, waiting, log] = await Promise.all([settings(),
    q('select id,slug,name,repo,hidden,featured,stars,synced_at,sync_error,owner_id,created_at from projects order by created_at desc'),
    q(`select u.id,u.username,u.name,u.avatar,u.is_admin,u.banned,u.discord_id,u.pass is not null as has_pass,u.created_at,(select count(*)::int from contributions c where c.user_id=u.id) n from users u order by u.created_at desc`),
    q(`select c.id,c.note,c.kind,c.url,c.at,p.name project,u.name person from contributions c join projects p on p.id=c.project_id join users u on u.id=c.user_id where not c.confirmed order by c.at desc limit 60`),
    q('select who,what,at from admin_log order by id desc limit 15')]);
  return { settings: set, owner: isOwner(me), full: isAdmin(me), open: panelOpen(set), openUntil: OPEN_ADMIN_UNTIL, github: { token: !!env.GITHUB_TOKEN, minutes: FRESH_MINUTES() }, projects,
    users: users.map(({ discord_id, ...u }) => ({ ...u, owner: isOwner({ ...u, discord_id }) })), waiting, log };
}
async function admin(me, m, what, id, act, b) {
  const full = isAdmin(me);
  if (!full && !panelOpen(await settings())) fail(403, 'Admins only.');
  if (!full && (what === 'users' || 'openAdmin' in b)) fail(403, 'Only a real admin can do this. The panel is open for testing.');
  if (m === 'GET' && !what) return panel(me);
  if (m !== 'PUT' && m !== 'POST') fail(404, 'Not found.');
  if (what === 'settings') {
    for (const k of Object.keys(DEFAULTS)) if (k in b) {
      const v = typeof DEFAULTS[k] === 'boolean' ? b[k] === true : text(b[k], 160);
      await q('insert into settings values($1,$2) on conflict(key) do update set value=excluded.value', [k, JSON.stringify(v)]);
      await note(me, { samples: v ? 'Turned sample data on' : 'Turned sample data off', signups: v ? 'Opened new accounts' : 'Closed new accounts', review: v ? 'Turned project review on' : 'Turned project review off', notice: v ? 'Changed the announcement' : 'Removed the announcement', openAdmin: v ? 'Opened the admin panel for testing' : 'Closed the admin panel to members' }[k]);
    }
    return panel(me);
  }
  if (what === 'projects') {
    const [p] = await q('select id,name,repo from projects where slug=$1', [id]); if (!p) fail(404, 'That project was removed.');
    if (act === 'sync') { if (!p.repo) fail(400, 'This project has no GitHub repository.'); await limit('resync:' + me.id, 60, 60); await sync(p); return panel(me); }
    if (typeof b.hidden === 'boolean') { await q('update projects set hidden=$2 where id=$1', [p.id, b.hidden]); await note(me, `${b.hidden ? 'Hid' : 'Showed'} project ${p.name}`); }
    if (typeof b.featured === 'boolean') { await q('update projects set featured=$2 where id=$1', [p.id, b.featured]); await note(me, `${b.featured ? 'Put' : 'Took'} ${p.name} ${b.featured ? 'in' : 'out of'} the spotlight`); }
    return panel(me);
  }
  if (what === 'users' && /^\d{1,9}$/.test(id || '')) {
    const [u] = await q('select id,username,discord_id,is_admin,pass from users where id=$1', [+id]); if (!u) fail(404, 'That member was removed.');
    if (u.id === me.id) fail(400, 'You cannot change your own access.');
    if (isOwner(u) || (u.is_admin && !isOwner(me))) fail(403, 'Only the site owner can change another admin.');
    if (act === 'reset') {
      if (!u.pass) fail(400, 'This member signs in with Discord and has no password.');
      const password = randomBytes(9).toString('base64url');
      await q('update users set pass=$2 where id=$1', [u.id, await hash(password)]); await q('delete from sessions where user_id=$1', [u.id]); await note(me, `Reset the password of ${u.username}`);
      return { ...await panel(me), password, username: u.username };
    }
    if (typeof b.admin === 'boolean') { if (!isOwner(me)) fail(403, 'Only the site owner can choose admins.'); await q('update users set is_admin=$2 where id=$1', [u.id, b.admin]); await note(me, `${b.admin ? 'Made' : 'Removed'} ${u.username} ${b.admin ? 'an admin' : 'as admin'}`); }
    if (typeof b.banned === 'boolean') { await q('update users set banned=$2, is_admin=is_admin and not $2 where id=$1', [u.id, b.banned]); if (b.banned) await q('delete from sessions where user_id=$1', [u.id]); await note(me, `${b.banned ? 'Blocked' : 'Unblocked'} ${u.username}`); }
    return panel(me);
  }
  fail(404, 'Not found.');
}

/* ---- routes ---- */
async function route(req, res, m, [a, id, sub, act], params, b) {
  if (a === 'auth' && m === 'GET') return discord(req, res, id, params);
  // Called by every visitor's page and by the daily cron. Safe to be public: it only touches rows that are due.
  if (a === 'sync' && m === 'GET') return syncStale(/vercel-cron/.test(req.headers['user-agent'] || '') ? 40 : 6);
  const me = await whoami(req);
  if (a === 'state' && m === 'GET') return state(me);
  const ip = (req.headers['x-vercel-forwarded-for'] || req.headers['x-real-ip'] || req.socket?.remoteAddress || '').split(',')[0].trim();
  if (m === 'POST' && (a === 'signup' || a === 'login')) {
    if (discordOnly()) fail(403, 'Sign in with Discord.');
    const username = text(b.username, 40).toLowerCase(), pw = String(b.password ?? '');
    if (pw.length > 200) fail(400, 'Use a password under 200 characters.');
    let uid;
    if (a === 'signup') {
      if (!(await settings()).signups) fail(403, 'New accounts are closed right now. Ask an admin.');
      if (!/^[a-z0-9_-]{2,20}$/.test(username)) fail(400, 'Usernames are 2 to 20 letters, numbers, - or _.');
      if (pw.length < 8) fail(400, 'Use at least 8 characters for the password.');
      await limit('signup:' + ip, 10, 60);
      const [u] = await q('insert into users(username,name,pass) values($1,$2,$3) on conflict(username) do nothing returning id', [username, text(b.name, 40) || username, await hash(pw)]);
      uid = u?.id ?? fail(409, 'That username is taken.');
    } else {
      await limit('login:' + ip, 30, 15); await limit('login:' + username, 10, 15);
      const [u] = await q('select id,pass,banned from users where username=$1', [username]);
      if (!await matches(pw, u?.pass)) fail(401, 'Wrong username or password.');
      if (u.banned) fail(403, 'This account is blocked. Ask an admin.');
      uid = u.id;
    }
    await startSession(req, res, uid);
    return state((await q('select id,username,discord_id,is_admin from users where id=$1', [uid]))[0]);
  }
  if (a === 'logout' && m === 'POST') {
    const t = cookie(req, 'mdv'); if (t) await q('delete from sessions where token_hash=$1', [sha(t)]);
    res.appendHeader('set-cookie', `mdv=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0${secure(req)}`);
    return state(null);
  }
  if (!me) fail(401, 'Sign in first.');
  if (a === 'admin') return admin(me, m, id, sub, act, b);

  if (a === 'github' && m === 'GET') {
    const repo = parseRepo(params.get('repo')) || fail(400, 'Write the repository as owner/name.');
    await limit('gh:' + me.id, 20, 60);
    const g = await repoInfo(repo);
    if (g.error === 'missing') fail(404, 'No public repository with that name.');
    if (g.error) fail(502, 'GitHub is not answering right now. Type the details in, or try again later.');
    return { repo, ...g };
  }
  if (a === 'me' && m === 'PUT') {
    const name = text(b.name, 40) || fail(400, 'Add your name.'), gh = text(b.github, 60).replace(/^(https?:\/\/)?(www\.)?github\.com\//i, '').replace(/^@|\/$/g, '');
    if (gh && !/^[A-Za-z0-9-]{1,39}$/.test(gh)) fail(400, 'That GitHub username does not look right.');
    await q('update users set name=$1, role=$2, bio=$3, skills=$4, github=$5 where id=$6', [name, text(b.role, 60), text(b.bio, 400), text(b.skills, 160), gh, me.id]);
    return state(me);
  }
  if (a === 'projects' && m === 'POST' && !id) {
    const p = await projectInput(b); await limit('project:' + me.id, 10, 1440);
    const hide = (await settings()).review && !isAdmin(me), base = slugify(p.name); let row;
    for (let i = 0; !row && i < 6; i++) [row] = await q(`insert into projects(slug,owner_id,hidden,${COLS}) values($1,$2,$3,${COLS.map((_, i) => '$' + (i + 4))}) on conflict(slug) do nothing returning id,repo`, [i ? `${base}-${randomBytes(2).toString('hex')}` : base, me.id, hide, ...COLS.map(c => p[c])]);
    if (!row) fail(409, 'Pick a different name.');
    await q(`insert into contributions(project_id,user_id,kind,note,confirmed) values($1,$2,'other','Started the project',true)`, [row.id, me.id]);
    if (row.repo) await sync(row);
    return { ...await state(me), waiting: hide };
  }
  if (a === 'projects' && id) {
    const [p] = await q('select id,owner_id,repo,hidden,name from projects where slug=$1', [id]);
    if (p?.hidden && !isAdmin(me)) fail(404, 'That project is not public right now.'); if (!p) fail(404, 'That project was removed.');
    if (sub === 'contributions' && m === 'POST') {
      const note = text(b.note, 200) || fail(400, 'Say what you did in a few words.'), link = url(b.url);
      await limit('log:' + me.id, 40, 1440);
      await q('insert into contributions(project_id,user_id,kind,note,url,confirmed) values($1,$2,$3,$4,$5,$6)', [p.id, me.id, KINDS.includes(b.kind) ? b.kind : 'other', note, link, p.owner_id === me.id]);
      return state(me);
    }
    if (sub) fail(404, 'Not found.');
    if (p.owner_id !== me.id && !isAdmin(me)) fail(403, 'Only the owner can change this project.');
    if (m === 'PUT') {
      const v = await projectInput(b);
      await q(`update projects set ${COLS.map((c, i) => `${c}=$${i + 2}`)} where id=$1`, [p.id, ...COLS.map(c => v[c])]);
      if (v.repo !== p.repo) { await q('update projects set stars=null, forks=null, commits30=null, gh=null, synced_at=null, sync_error=default where id=$1', [p.id]); if (v.repo) await sync({ id: p.id, repo: v.repo }); }
      return state(me);
    }
    if (m === 'DELETE') { await q('delete from projects where id=$1', [p.id]); if (p.owner_id !== me.id) await note(me, `Deleted project ${p.name}`); return state(me); }
  }
  if (a === 'contributions' && /^\d{1,9}$/.test(id || '')) {
    const [c] = await q('select c.id, c.user_id, p.owner_id from contributions c join projects p on p.id=c.project_id where c.id=$1', [+id]); if (!c) fail(404, 'That contribution was already removed.');
    const boss = c.owner_id === me.id || isAdmin(me);
    if (sub === 'confirm' && m === 'POST') { if (!boss) fail(403, 'Only the project owner can confirm.'); await q('update contributions set confirmed=true where id=$1', [c.id]); return state(me); }
    if (!sub && m === 'DELETE') { if (!boss && c.user_id !== me.id) fail(403, 'You can only remove your own contributions.'); await q('delete from contributions where id=$1', [c.id]); if (c.user_id !== me.id && c.owner_id !== me.id) await note(me, 'Removed a contribution'); return state(me); }
  }
  fail(404, 'Not found.');
}

async function body(req) {
  if (req.method === 'GET' || req.method === 'DELETE') return {};
  if (!(req.headers['content-type'] || '').startsWith('application/json')) fail(415, 'Send JSON.');
  let d;
  try {
    d = req.body; // already parsed on Vercel
    if (d === undefined) { let s = ''; for await (const c of req) { s += c; if (s.length > 2e4) fail(413, 'That is too long.'); } d = JSON.parse(s || '{}'); }
  } catch (e) { if (e instanceof Fail) throw e; fail(400, 'Send JSON.'); }
  return d && typeof d === 'object' ? d : {};
}
export default async function handler(req, res) {
  res.setHeader('cache-control', 'no-store');
  try {
    const u = new URL(req.url, 'http://x'), parts = (/^\/api\/index\/?$/.test(u.pathname) ? u.searchParams.get('__path') || '' : u.pathname.replace(/^\/api\/?/, '')) // Vercel may hand over the rewritten address
      .split('/').filter(Boolean).map(decodeURIComponent);
    if (req.method !== 'GET' && req.headers.origin && new URL(req.headers.origin).host !== req.headers.host) fail(403, 'Request came from another site.');
    const d = await route(req, res, req.method, parts, u.searchParams, await body(req));
    if (!res.writableEnded) { res.setHeader('content-type', 'application/json'); res.end(JSON.stringify(d)); }
  } catch (e) {
    if (!(e instanceof Fail)) console.error(e);
    if (res.writableEnded) return;
    res.statusCode = e.status || 500; res.setHeader('content-type', 'application/json');
    res.end(JSON.stringify({ error: e instanceof Fail ? e.message : e.code === 'NO_DATABASE' ? 'The site is online, but its database is not connected yet. Add a Postgres database in Vercel, then redeploy.' : 'The server had a problem. Try again in a minute.' }));
  }
}
