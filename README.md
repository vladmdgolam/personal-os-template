# personal-os-template

a forkable starter for a macos-inspired personal website. dock, multi-window desktop, notes, messages, photos, weather, finder, terminal — all in the browser.

forked from [alanagoyal/alanagoyal](https://github.com/alanagoyal/alanagoyal). the supabase backend has been stripped out — notes/photos persist in your browser's localStorage instead of a database. wire your own backend back in when you outgrow that.

## what's included

a macos sierra–themed desktop with:

- **window management** — draggable, resizable windows; minimize, maximize, close
- **dock + menu bar** — apple/file/app menus, status menus, notification center
- **notes** — apple notes clone with markdown, public seed notes + private localStorage notes
- **messages** — imessage clone with ai-powered contacts (powered by gpt via braintrust proxy)
- **finder** — file browser with sidebar, recents, applications, github repos
- **textedit / preview** — simple document apps
- **calendar / photos / weather / settings / iterm** — supporting apps

## quickstart

```bash
git clone <your-fork-url> my-personal-os
cd my-personal-os
npm install
cp .env.example .env.local
# add at minimum BRAINTRUST_API_KEY (for the messages app)
npm run dev
```

open `http://localhost:3000`.

## personalize

edit these files to make it yours:

| what | where |
|------|-------|
| your name + url | `config/site.ts` |
| your headshot | `public/headshot.jpg` (square works best) |
| public notes shown to everyone | `lib/notes/seed.ts` |
| messages contacts (the ai personas) | `data/messages/initial-contacts.ts` |
| seeded conversations | `data/messages/initial-conversations.ts` |
| photos in the photos app | `lib/photos/seed.ts` (drop images in `public/photos/`) |

## persistence

| feature | where it lives |
|---------|----------------|
| public notes | `lib/notes/seed.ts` (in-repo, read-only at runtime) |
| private notes | `localStorage` (`session_notes` + `session_id`) |
| pinned notes | `sessionStorage` (`pinnedNotes`) |
| photos | `lib/photos/seed.ts` (in-repo) |
| photo favorites | `localStorage` (`photosFavorites`) |
| messages threads | `localStorage` (managed by the messages app) |
| dock + window state | `localStorage` (managed by `lib/sidebar-persistence.ts`) |

clear site data to reset.

## env

only one is required:

- `BRAINTRUST_API_KEY` — proxies the messages app's chat completions through [braintrust](https://braintrust.dev). swap for an openai-compatible provider if you prefer.

optional:

- `NEXT_PUBLIC_SITE_URL` — used for sitemap.xml and OG metadata
- `GITHUB_TOKEN` — increases github api rate limits for the iterm/finder github views
- `REVALIDATE_TOKEN` — only relevant if you wire up your own backend with on-demand ISR

## deploy

works out of the box on [vercel](https://vercel.com). connect the repo, set `BRAINTRUST_API_KEY`, and ship.

## adding your own backend

`lib/notes/store.ts` is the only place that touches note storage. swap its localStorage calls for fetches against your api/database (supabase, postgres, sqlite, whatever) and the rest of the notes app keeps working. same pattern for `lib/photos/use-photos.ts`.

## license

MIT — see `LICENSE.md`. upstream is also MIT; please credit alana goyal if you ship this publicly.
