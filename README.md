<p align="center"><img src="docs/logo.svg" width="96" height="96" alt="Margin logo"></p>

<h1 align="center">Margin</h1>

<p align="center">A calm Markdown notes app you host yourself on Cloudflare's free plan.<br>Works offline, installs like an app, and your AI assistant can use it too.</p>

<p align="center">
  <img src="https://img.shields.io/badge/version-1.0.0-12756A" alt="Version 1.0.0">
  <img src="https://img.shields.io/badge/Nuxt-4-00DC82?logo=nuxt&logoColor=white" alt="Nuxt 4">
  <img src="https://img.shields.io/badge/Vue-3-4FC08D?logo=vuedotjs&logoColor=white" alt="Vue 3">
  <img src="https://img.shields.io/badge/JavaScript%20%2F%20TypeScript-ES2022-F7DF1E?logo=javascript&logoColor=black" alt="JavaScript and TypeScript">
  <img src="https://img.shields.io/badge/Cloudflare-Workers%20%2B%20D1-F38020?logo=cloudflare&logoColor=white" alt="Cloudflare Workers and D1">
  <img src="https://img.shields.io/badge/PWA-installable-5A0FC8?logo=pwa&logoColor=white" alt="Installable PWA">
  <img src="https://img.shields.io/badge/MCP-server-191919" alt="MCP server">
  <img src="https://img.shields.io/badge/license-MIT-F2B832" alt="MIT license">
  <img src="https://img.shields.io/badge/PRs-welcome-brightgreen" alt="PRs welcome">
</p>

![Margin in light mode](docs/screens-1.png)

![Margin in dark mode](docs/screens-2.png)

## What it does

**Writing**
- Full Markdown: tables that scroll sideways, code blocks with highlighting, copy and wrap, task lists.
- Attach images, draw, undo and redo.
- Page colours and backgrounds for each note.

**Organising**
- Folders, pinning, search, list or masonry grid.
- Long press a note for options, or hold and drag to reorder.

**Everywhere**
- Local first: keeps working offline and syncs when you are back. If a note changes in two places, both versions are kept.
- Installable on phones and desktops, with light and dark themes.
- JSON export and import.

**Private**
- Accounts with password and an optional 12-word recovery phrase.
- PIN lock for the whole app.
- Locked notes are end-to-end encrypted. See [SECURITY.md](SECURITY.md) for exactly what is and is not covered.

**AI apps**
- A built-in [MCP](https://modelcontextprotocol.io) server with OAuth, so Claude and other clients can create, edit and organise your notes.

## Run it on your computer

You need Node 22 or newer. No Cloudflare account is needed.

```bash
git clone https://github.com/Innocent8475/Margin.git
cd Margin
npm install
npm run db:local    # creates the local database
npm run preview     # builds and serves http://localhost:8787
```

`npm run dev` gives hot reload (without the service worker).
Encryption, PIN lock and installing need `localhost` or HTTPS.

## Deploy to Cloudflare

The free plan is enough for personal use.

1. Sign in: `npx wrangler login`
2. Create the database: `npx wrangler d1 create margin`
3. Put the printed `database_id` in `wrangler.jsonc`, replacing the one there. If wrangler offers to edit the file, say no.
4. Create the tables: `npm run db:remote`
5. Deploy: `npm run deploy`
6. Open the printed URL, create your account and save the recovery phrase.

Only the first account can be created. To let others sign up, set `"SIGNUPS": "open"` in `wrangler.jsonc`.

### Deploy on every push

In the Cloudflare dashboard, connect your fork under **Workers Builds** with:

| Setting | Value |
|---|---|
| Build command | `npm run build` |
| Deploy command | `npx wrangler deploy` |

The Worker name must match `name` in `wrangler.jsonc`. Run `npm run db:remote` yourself whenever `schema.sql` changes.

If sign-in fails with "exceeded CPU time" in `npx wrangler tail`, password hashing is over your plan's CPU limit.

## Connect an AI app

Your server address is `https://YOUR-APP.workers.dev/mcp` (Streamable HTTP, OAuth sign-in).

- **Claude:** Settings, Connectors, Add custom connector, paste the address, Connect.
- **Claude Code:** `claude mcp add --transport http margin https://YOUR-APP.workers.dev/mcp`, then `/mcp` to sign in.

You choose read only, or read and edit. Disconnect apps under Settings, AI apps.
Locked notes cannot be read or edited by AI apps.

## Project layout

| Path | What is in it |
|---|---|
| `app/pages` | Sign-in and the app shell |
| `app/components` | Editor, note list, drawer, PIN pad, drawing, settings |
| `app/composables` | Local-first store and sync, encryption, UI state |
| `app/assets/main.css` | Design tokens and styles |
| `server/api` | Accounts, sync, images, encryption key |
| `server/utils` | Sessions, OAuth, MCP tools |
| `schema.sql` | D1 tables |

The design language is described in [docs/design-system.md](docs/design-system.md).

Desktop shortcuts: `N` new note, `/` search, `Ctrl+B`, `Ctrl+I`, `Ctrl+Z`, `Ctrl+Y`, `Esc`.

## Contributing

Issues and pull requests are welcome. Start with [CONTRIBUTING.md](CONTRIBUTING.md).

## License

Margin is released under the [MIT license](LICENSE).

It builds on other people's work, which keeps its own license:

| What | License |
|---|---|
| [Instrument Sans](https://github.com/Instrument/instrument-sans) font | SIL OFL 1.1 |
| [Iconsax](https://iconsax-react.pages.dev) icons (Broken style) | MIT, as listed by `iconsax-react` |
| Nuxt, Vue, marked, @scure/bip39, zod | MIT |
| DOMPurify | MPL-2.0 or Apache-2.0 |
| idb-keyval, MCP server SDK | Apache-2.0 |
| highlight.js | BSD-3-Clause |
