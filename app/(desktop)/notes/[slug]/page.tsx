import { redirect } from "next/navigation";
import { Metadata } from "next";
import { isMobileRequest } from "@/lib/is-mobile-request";
import { SEED_NOTES } from "@/lib/notes/seed";
import { siteConfig } from "@/config/site";
import { NotesDesktopPage } from "./notes-desktop-page";

function getSeedNote(slug: string) {
  return SEED_NOTES.find((note) => note.slug === slug) ?? null;
}

// Public seed notes are statically prerendered; private session notes are
// resolved client-side from localStorage and don't need a static route.
export async function generateStaticParams() {
  return SEED_NOTES.map(({ slug }) => ({ slug }));
}

export const dynamicParams = true;

type PageProps = {
  params: Promise<{ slug: string }>;
};

export async function generateMetadata({
  params,
}: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const cleanSlug = slug.replace(/^notes\//, "");
  const note = getSeedNote(cleanSlug);

  const title = note?.title || "new note";
  const emoji = note?.emoji || "👋🏼";

  return {
    title: siteConfig.title,
    openGraph: {
      images: [
        `/notes/api/og/?title=${encodeURIComponent(title)}&emoji=${encodeURIComponent(emoji)}`,
      ],
    },
  };
}

export default async function NotePage({ params }: PageProps) {
  const { slug } = await params;
  const cleanSlug = slug.replace(/^notes\//, "");
  const seedNote = getSeedNote(cleanSlug);
  const initialIsMobile = await isMobileRequest();

  // Public seed notes can be SSR'd; everything else (session notes / unknown
  // slugs) is resolved client-side. If the slug looks like a session note,
  // hand it to the client; otherwise redirect to the notes home.
  if (!seedNote && !cleanSlug.startsWith("new-note-")) {
    return redirect("/notes");
  }

  return (
    <NotesDesktopPage
      slug={cleanSlug}
      initialIsMobile={initialIsMobile}
      initialNote={seedNote ?? undefined}
    />
  );
}
