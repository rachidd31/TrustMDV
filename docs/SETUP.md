# TrustMDV setup guide

A leaderboard for your Discord community's projects. Anyone can browse. Members sign in to add projects and log contributions.

## Run it on your computer

Needs Node 20 or newer.

    npm install
    npm run dev

Open http://localhost:3000. Data is kept in the `.data` folder, so no database setup is needed.

## Put it online (Vercel)

1. Push this folder to a GitHub repository and import it in Vercel. The settings in `vercel.json` are used automatically.
2. In the Vercel project, open Storage and add a Postgres database (Neon works). It sets `DATABASE_URL` for you.
3. Redeploy. Tables are created on the first visit.

The site starts with well-known GitHub projects as examples, saved on 22 December 2026 in `public/sample.js`. Turn them off in Admin, Overview, "Show sample data". They are never stored in the database.

## Discord sign-in (recommended)

1. Create an application at https://discord.com/developers/applications.
2. Under OAuth2, add the redirect `https://YOUR-SITE/api/auth/callback`.
3. Set `DISCORD_CLIENT_ID`, `DISCORD_CLIENT_SECRET` and `SITE_URL` in Vercel.
4. Set `DISCORD_GUILD_ID` to your server's ID so only its members can sign in with Discord.
5. Set `DISCORD_ONLY=1` to turn off username and password accounts.

All settings are listed in `.env.example`. There is no "forgot password" email, which is another reason to prefer Discord.

## How ranking works

- Contributors: distinct members who logged at least one contribution. Several entries by one person count once.
- Stars, forks, commits (30 days): from GitHub (see below).
- Growing fastest: new contributors in the last 30 days.
- Ties are broken by contributors, then stars, then name.

A contribution counts immediately. The project owner can confirm it or remove it. Admins can edit or delete anything.

## GitHub data

- A project's repository is read when it is added, from the public GitHub API. Private repositories are refused.
- While anyone has the site open, repositories that are due are checked again: every hour with `GITHUB_TOKEN`, every 6 hours without. A daily job covers days with no visitors.
- If GitHub is down or the repository disappears, the last good numbers stay and the admin panel shows the problem.
- Make a token at https://github.com/settings/personal-access-tokens with public read access only.

## Admin panel

Create your account first, then set `ADMIN_USERNAMES` (or `ADMIN_DISCORD_IDS`) to it and redeploy. An Admin button appears when you sign in. On your own computer, the first account is the owner.

For testing, every signed-in member can open the panel until 29 December 2026 (`OPEN_ADMIN_UNTIL` in `api/index.js`), without the actions that delete, block or reset. An admin can close it earlier in the panel.

Owners can make other members admins. Admins can switch sample data, sign-ups and project review, post an announcement, hide, spotlight or delete projects, block members, reset passwords, and confirm or remove contributions.

## Files

- `public/` the website
- `api/index.js` accounts, projects, contributions
- `lib/` database and GitHub
- `test.js` run with `npm test`
