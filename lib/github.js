// Public GitHub numbers. Works without a token (60 requests an hour); set GITHUB_TOKEN for 5,000.
const REPO = /^[A-Za-z0-9_-]{1,39}\/(?!\.{1,2}$)[A-Za-z0-9_.-]{1,100}$/;
export function parseRepo(input) {
  const r = String(input || '').trim().replace(/^(https?:\/\/)?(www\.)?github\.com\//i, '').split(/[?#]/)[0].split('/').slice(0, 2).join('/').replace(/\.git$/, '').replace(/\/$/, '');
  return REPO.test(r) ? r : null;
}
async function gh(path) {
  const headers = { accept: 'application/vnd.github+json', 'user-agent': 'trustmdv' };
  if (process.env.GITHUB_TOKEN) headers.authorization = `Bearer ${process.env.GITHUB_TOKEN}`;
  return fetch('https://api.github.com/repos/' + path, { headers, signal: AbortSignal.timeout(8000) });
}
// Asking for one item per page makes the last page number equal the total.
async function total(path) {
  const r = await gh(path); if (!r.ok) return null;
  const last = /[?&]page=(\d+)>; rel="last"/.exec(r.headers.get('link') || '');
  return last ? +last[1] : (await r.json()).length;
}
// Three requests per repository: the repo itself, its recent commits, and its contributors.
export async function repoInfo(repo) {
  const r = await gh(repo).catch(() => null);
  if (!r) return { error: 'down' };
  if (r.status === 404 || r.status === 451) return { error: 'missing' };
  if (r.status === 401) return { error: 'token' };
  if (r.status === 403 || r.status === 429) return { error: 'limit' };
  if (!r.ok) return { error: 'down' };
  const d = await r.json(), since = new Date(Date.now() - 30 * 864e5).toISOString();
  if (d.private) return { error: 'missing' }; // a token could see it, but visitors should not
  const [commits30, people] = await Promise.all([
    total(`${repo}/commits?per_page=1&since=${since}`).catch(() => null),
    gh(`${repo}/contributors?per_page=100`).then(r => r.status === 200 ? r.json() : null).catch(() => null)]);
  const crew = Array.isArray(people) ? people.filter(p => p.type === 'User') : null;
  return { name: d.name, tagline: (d.description || '').length > 140 ? d.description.slice(0, 138).replace(/\s+\S*$/, '') + '…' : d.description || '', stack: [d.language, ...(d.topics || []).slice(0, 4)].filter(Boolean).join(', '),
    site: /^https:\/\//.test(d.homepage || '') ? d.homepage : '', stars: d.stargazers_count, forks: d.forks_count, commits30,
    gh: { issues: d.open_issues_count ?? 0, pushed: d.pushed_at || null, people: crew && crew.length, top: (crew || []).slice(0, 12).map(p => ({ login: p.login, avatar: p.avatar_url, n: p.contributions })) } };
}
