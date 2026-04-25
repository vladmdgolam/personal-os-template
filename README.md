# personal-os-template

a forkable starter for a macos-inspired personal website. dock, multi-window desktop, notes, messages, photos, weather, finder, terminal — all in the browser. **runs offline with zero infra.**

forked from [alanagoyal/alanagoyal](https://github.com/alanagoyal/alanagoyal). supabase and braintrust have been stripped — notes/photos persist in your browser's localStorage, and the messages app uses a canned-response stub instead of an LLM. wire your own backend / model in when you outgrow that.

## what's included

a macos sierra–themed desktop with:

- **window management** — draggable, resizable windows; minimize, maximize, close
- **dock + menu bar** — apple/file/app menus, status menus, notification center
- **notes** — apple notes clone with markdown, public seed notes + private localStorage notes
- **messages** — imessage clone with stubbed contact replies (swap in your own LLM in `app/api/chat/route.ts`)
- **finder** — file browser with sidebar, recents, applications, github repos
- **textedit / preview** — simple document apps
- **calendar / photos / weather / settings / iterm** — supporting apps

## quickstart

```bash
git clone <your-fork-url> my-personal-os
cd my-personal-os
npm install
npm run dev
```

open `http://localhost:3000`. no `.env` required.

## personalize

edit these files to make it yours:

| what | where |
|------|-------|
| your name + url | `config/site.ts` |
| your headshot | `public/headshot.jpg` (square works best) |
| public notes shown to everyone | `lib/notes/seed.ts` |
| messages contacts | `data/messages/initial-contacts.ts` |
| seeded conversations | `data/messages/initial-conversations.ts` |
| photos in the photos app | `lib/photos/seed.ts` (drop images in `public/photos/`) |
| github username (iterm/finder repo browser) | `lib/github.ts` |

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

every variable is optional:

- `NEXT_PUBLIC_SITE_URL` — used for sitemap.xml and OG metadata
- `GITHUB_TOKEN` — increases github api rate limits for the iterm/finder github views
- `REVALIDATE_TOKEN` — only relevant if you wire up your own backend with on-demand ISR

## deploy

works out of the box on [vercel](https://vercel.com). connect the repo and ship — no env vars needed.

## extending

three places to plug things back in:

- **real chat** — `app/api/chat/route.ts` ships a canned-response stub. replace `pickActions()` with a call to OpenAI, Anthropic, or any provider. the `{ actions: [...] }` response shape is what the messages app expects.
- **persisted notes** — `lib/notes/store.ts` is the only place note storage lives. swap localStorage for a real backend (supabase, postgres, sqlite, whatever) and the notes app keeps working unchanged.
- **persisted photos** — same pattern in `lib/photos/use-photos.ts`.

## license

MIT — see `LICENSE.md`. upstream is also MIT; please credit alana goyal if you ship this publicly.
