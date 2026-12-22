// Postgres when DATABASE_URL is set; otherwise a local file database (PGlite) so `npm run dev` needs no setup.
const SCHEMA = `
select pg_advisory_xact_lock(726101);
create table if not exists users(
  id int generated always as identity primary key, username text not null unique, name text not null, pass text,
  discord_id text unique, avatar text not null default '', role text not null default '', bio text not null default '',
  skills text not null default '', github text not null default '', created_at timestamptz not null default now());
create table if not exists sessions(
  token_hash text primary key, user_id int not null references users on delete cascade, expires_at timestamptz not null);
create table if not exists projects(
  id int generated always as identity primary key, slug text not null unique, name text not null, tagline text not null,
  about text not null default '', category text not null, stack text not null default '', help text not null default '',
  repo text not null default '', site text not null default '', image text not null default '',
  owner_id int not null references users on delete cascade, stars int, forks int, commits30 int,
  synced_at timestamptz, created_at timestamptz not null default now());
create table if not exists contributions(
  id int generated always as identity primary key, project_id int not null references projects on delete cascade,
  user_id int not null references users on delete cascade, kind text not null, note text not null,
  url text not null default '', confirmed boolean not null default false, at timestamptz not null default now());
create index if not exists contributions_project on contributions(project_id);
create index if not exists contributions_user on contributions(user_id, at);
create table if not exists attempts(key text not null, at timestamptz not null default now());
create index if not exists attempts_key on attempts(key, at);
alter table users add column if not exists is_admin boolean not null default false;
alter table users add column if not exists banned boolean not null default false;
alter table projects add column if not exists hidden boolean not null default false;
alter table projects add column if not exists featured boolean not null default false;
alter table projects add column if not exists tried_at timestamptz;
alter table projects add column if not exists sync_error text not null default '';
alter table projects add column if not exists gh jsonb;
create table if not exists settings(key text primary key, value text not null);
create table if not exists admin_log(id int generated always as identity primary key, who text not null, what text not null, at timestamptz not null default now());
`;

export const LOCAL = !process.env.DATABASE_URL && !process.env.POSTGRES_URL && !process.env.VERCEL;
let ready;
async function connect() {
  const url = process.env.DATABASE_URL || process.env.POSTGRES_URL;
  if (url) {
    const { default: pg } = await import('pg');
    const pool = new pg.Pool({ connectionString: url, max: 3 });
    await pool.query(SCHEMA);
    return (sql, args) => pool.query(sql, args).then(r => r.rows);
  }
  if (process.env.VERCEL) throw Object.assign(new Error('DATABASE_URL is not set. Connect a Postgres database to this project.'), { code: 'NO_DATABASE' });
  const { PGlite } = await import('@electric-sql/pglite');
  const db = new PGlite(process.env.PGLITE_DIR || './.data');
  await db.exec(SCHEMA);
  return (sql, args) => db.query(sql, args).then(r => r.rows);
}
export async function q(sql, args = []) {
  ready ??= connect().catch(e => { ready = undefined; throw e; });
  return (await ready)(sql, args);
}
