import { Note } from "./types";

// Public notes shipped with the template. Edit these to personalize the desktop.
// They render for every visitor and cannot be deleted in-app.
export const SEED_NOTES: Note[] = [
  {
    id: "00000000-0000-0000-0000-000000000001",
    slug: "about-me",
    title: "about me",
    emoji: "👋🏼",
    content: `# hi, i'm you

this is a personal-os template — a macos-inspired desktop in your browser.

- edit this note in \`lib/notes/seed.ts\`
- swap the headshot at \`public/headshot.jpg\`
- update your name in \`config/site.ts\`

everything below the seed notes lives in your browser's localStorage. clear site data to reset.
`,
    public: true,
    session_id: null,
    category: "today",
    created_at: new Date("2026-01-01T00:00:00.000Z").toISOString(),
  },
  {
    id: "00000000-0000-0000-0000-000000000002",
    slug: "quick-links",
    title: "quick links",
    emoji: "🔗",
    content: `# quick links

- [your site](https://example.com)
- [github](https://github.com)
- [twitter](https://twitter.com)
`,
    public: true,
    session_id: null,
    category: "today",
    created_at: new Date("2026-01-02T00:00:00.000Z").toISOString(),
  },
  {
    id: "00000000-0000-0000-0000-000000000003",
    slug: "how-it-works",
    title: "how it works",
    emoji: "🛠️",
    content: `# how it works

- **public notes** are checked into the repo at \`lib/notes/seed.ts\`. visible to every visitor.
- **private notes** are stored in your browser's localStorage under the \`session_id\` key. only you can see them.
- **images** pasted into notes are embedded as data URLs. fine for a few photos, not for hundreds.

want real persistence? wire your own backend back in — \`lib/notes/store.ts\` is a thin layer you can swap.
`,
    public: true,
    session_id: null,
    category: "today",
    created_at: new Date("2026-01-03T00:00:00.000Z").toISOString(),
  },
];
