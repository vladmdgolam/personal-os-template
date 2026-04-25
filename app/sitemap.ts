import { MetadataRoute } from 'next'
import { SEED_NOTES } from '@/lib/notes/seed'

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
    const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? '';

    const notesUrls = SEED_NOTES.map((note) => ({
        url: `${siteUrl}/notes/${note.slug}`,
        lastModified: new Date(note.created_at),
    }));

    return [
        {
            url: siteUrl,
            lastModified: new Date(),
        },
        {
            url: `${siteUrl}/notes`,
            lastModified: new Date(),
        },
        ...notesUrls,
    ]
}
