/* Sample projects and members. Shown only while the admin switch "Show sample data" is on. Never saved to the database. */
{
const DAY = 864e5;
let seed = 11; const R = () => (seed = seed * 16807 % 2147483647) / 2147483647, pick = a => a[Math.floor(R() * a.length)];
const people = [['Yasmine Alaoui', 'Frontend developer', 'React, CSS'], ['Omar Tazi', 'Backend engineer', 'Go, Postgres'], ['Lina Haddad', 'Product designer', 'Figma, branding'], ['Marco Ferri', 'ML student', 'PyTorch, Python'], ['Salma Idrissi', 'Technical writer', 'Docs, French'], ['Jonas Weber', 'DevOps engineer', 'Docker, CI'], ['Aya Benali', 'Mobile developer', 'Flutter, Kotlin'], ['Kofi Mensah', 'Full-stack developer', 'Next.js, Node'], ['Nour El Fassi', 'Data analyst', 'SQL, Pandas'], ['Tomás Rivera', 'Game developer', 'Godot, Blender'], ['Hana Suzuki', 'UX researcher', 'Interviews, Figma'], ['Rayan Bakkali', 'Security student', 'Rust, CTFs'], ['Ines Moreau', 'Frontend developer', 'Vue, a11y'], ['Dev Patel', 'AI engineer', 'LLMs, Python'], ['Malak Chraibi', 'Illustrator', 'Procreate, motion'], ['Eli Novak', 'Systems programmer', 'Rust, C'], ['Zineb Kabbaj', 'QA engineer', 'Playwright, testing'], ['Sam Okafor', 'Student', 'Python, learning Go'], ['Adam Lahlou', 'Backend developer', 'Laravel, Redis'], ['Freya Lind', 'Community manager', 'Events, writing'], ['Hugo Blanc', 'Student', 'JavaScript'], ['Meryem Saidi', 'Data scientist', 'R, Python']];
const projects = [
  ['Darija Speech', 'Open speech-to-text model for Moroccan Arabic', 'AI', 'Python, PyTorch', 17, 412, 58, 96, 'Native speakers to record 10 minutes of audio, and someone who knows data cleaning.', 84],
  ['Pingboard', 'Status pages your users can actually read', 'Web app', 'Next.js, Postgres', 14, 688, 71, 43, '', 90],
  ['Standup Bot', 'Collects daily standups in Discord and posts one tidy summary', 'Bot', 'TypeScript, Node', 13, 203, 34, 61, 'Testers with an active server.', 70],
  ['Lantern', 'Puzzle game where light is the only tool', 'Game', 'Godot, Blender', 11, 156, 12, 118, 'A sound designer, and people to try level 4.', 82],
  ['Queryless', 'Ask your CSV a question, get a chart back', 'Data', 'Python, DuckDB', 10, 954, 102, 27, '', 88],
  ['Souk Prices', 'Tracks weekly vegetable prices across city markets', 'Data', 'Flutter, Supabase', 9, 87, 9, 38, 'Someone to add prices for Fes and Agadir.', 60],
  ['Lintel', 'Finds accessibility bugs before your pull request does', 'Dev tool', 'Rust, WebAssembly', 7, 531, 46, 52, '', 76],
  ['First PR', 'Guided path to your first open source contribution', 'Learning', 'Astro, MDX', 7, 298, 87, 19, 'Writers. Each lesson takes about an hour.', 25],
  ['Pocket Budget', 'Expense tracker that works offline', 'Mobile', 'Kotlin', 5, 64, 7, 31, 'An Android tester with an older phone.', 50],
  ['Threadkeeper', 'Turns long Discord threads into searchable notes', 'AI', 'Python, SQLite', 5, 141, 15, 74, 'Help with the search ranking.', 18],
  ['Typeface Zoo', 'Compare Arabic and Latin fonts side by side', 'Web app', 'Svelte', 4, 119, 8, 6, '', 66],
  ['Shellmate', 'Explains any terminal command before you run it', 'Dev tool', 'Go', 2, 37, 3, 22, 'First contributors welcome. Good Go starter issues.', 5]];
const notes = { code: ['Fixed a crash when the list is empty', 'Added keyboard shortcuts', 'Cut page load time in half', 'Moved the sync job to a queue', 'Added dark mode', 'Fixed login on small screens'], design: ['Redrew the icon set', 'New onboarding screens', 'Cleaned up spacing on the settings page'], docs: ['Wrote the setup guide', 'Translated the readme to French', 'Added examples to the API page'], testing: ['Tested on three older phones', 'Wrote end-to-end tests for sign-up', 'Reported and reproduced four bugs'], idea: ['Suggested the weekly summary feature', 'Ran a feedback session with five users'], other: ['Set up the build pipeline', 'Organised the launch post'] };
const slug = t => t.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
function sample() {
  const now = Date.now(), d = { contributions: [] };
  d.users = people.map(([name, role, skills], i) => ({ id: i + 1, username: name.split(' ')[0].toLowerCase().normalize('NFD').replace(/[^a-z]/g, ''), name, role, skills, bio: '', github: '' }));
  let id = 1;
  d.projects = projects.map(([name, tagline, category, stack, size, stars, forks, commits30, help, age], i) => {
    const pid = i + 1, crew = [...d.users].map(u => [R() - u.id * .008, u]).sort((a, b) => b[0] - a[0]).slice(0, size).map(x => x[1]), born = now - age * DAY, lean = .6 + R() * 1.1;
    crew.forEach((u, k) => {
      const first = k ? born + Math.pow(k / size, lean) * (age - 1) * DAY + R() * .8 * DAY : born, times = k ? 1 + Math.floor(R() * R() * 5) : 2 + Math.floor(R() * 4);
      for (let t = 0; t < times; t++) { const kind = t || k ? pick(['code', 'code', 'code', 'design', 'docs', 'testing', 'idea', 'other']) : 'other'; d.contributions.push({ id: id++, project_id: pid, user_id: u.id, kind, note: t || k ? pick(notes[kind]) : 'Started the project', url: '', confirmed: R() < .6, at: new Date(t ? first + R() * (now - 36e5 - first) : first).toISOString() }); }
    });
    return { id: pid, slug: slug(name), name, tagline, category, stack, stars, forks, commits30, help, about: tagline + '. Anyone in the Discord can pick something up, and small contributions are welcome.', repo: '', site: '', image: '', owner_id: crew[0].id, created_at: new Date(born).toISOString() };
  });
  // negative ids keep samples apart from real rows
  for (const x of [...d.users, ...d.projects, ...d.contributions]) { x.id = -x.id; x.sample = true; }
  for (const p of d.projects) p.owner_id = -p.owner_id;
  for (const c of d.contributions) { c.project_id = -c.project_id; c.user_id = -c.user_id; }
  return d;
}
let once; window.SAMPLE = () => once ??= sample();
}
