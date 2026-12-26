# Margin

Notes app: Nuxt 4, Cloudflare Workers + D1, installable PWA.

## Test on your computer (no Cloudflare account needed)

Needs Node 22 or newer.

    npm install
    npm run db:local      # creates the local database
    npm run preview       # builds, then serves http://localhost:8787

`npm run dev` gives hot reload (no service worker in dev).
To try it on a phone, deploy it: PIN lock and installing need HTTPS.

## Deploy

1. Sign in:            npx wrangler login
2. Create the database: npx wrangler d1 create margin
3. Copy the `database_id` it prints into `wrangler.jsonc`.
   If wrangler offers to edit the file for you, say no.
4. Create the tables:   npm run db:remote
5. Deploy:              npm run deploy
6. Open the URL it prints, create your account, and keep the 12-word phrase.
7. Set `"SIGNUPS": "closed"` in `wrangler.jsonc` and run `npm run deploy` again.

Later changes: just `npm run deploy`. The cache version updates itself.

If sign-in fails with "exceeded CPU time" in `npx wrangler tail`, password hashing
is over the free plan's CPU limit; the Workers paid plan fixes it.

## Using it

- Long press (or right click) a note: options. Hold and move: reorder.
- Desktop: N new note, / search, Ctrl+B, Ctrl+I, Ctrl+Z, Ctrl+Y, Esc.
- The PIN hides notes inside the app. It does not encrypt them: the database,
  the device storage and exported backups hold readable text.

## Layout

    app/pages            sign-in and the app shell (routes)
    app/components       editor, note list, drawer, PIN pad, drawing, settings
    app/composables      local-first store and sync, UI state, note actions
    app/assets/main.css  design tokens and styles
    server/api           accounts, sync, images
    schema.sql           D1 tables
