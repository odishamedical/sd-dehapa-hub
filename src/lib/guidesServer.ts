import guidesCatalog from "@/data/guides_catalog.json";
import { HIDDEN_BOOK_SLUGS } from "@/data/v3Books";

export function getGuideBookSummary(bookSlug: string) {
  if (HIDDEN_BOOK_SLUGS.has(bookSlug)) return null;
  const book = (guidesCatalog as any[]).find((b) => b.slug === bookSlug);
  if (!book) return null;
  return {
    slug: book.slug as string,
    title: book.title as string,
    subtitle: (book.subtitle || "") as string,
    author: (book.author || "") as string,
    authorSlug: (book.authorSlug || "") as string,
    isbn: (book.isbn || "") as string,
    mrp: (book.mrp || "") as string,
    chapters: (book.chapters || []).map((c: any) => ({
      slug: c.slug as string,
      title: c.title as string,
      excerpt: (c.excerpt || "") as string,
    })),
  };
}

export function getGuideChapterPayload(bookSlug: string, chapterSlug: string) {
  if (HIDDEN_BOOK_SLUGS.has(bookSlug)) return null;
  const book = (guidesCatalog as any[]).find((b) => b.slug === bookSlug);
  if (!book) return null;
  const chapters = book.chapters || [];
  const chapterIndex = chapters.findIndex((c: any) => c.slug === chapterSlug);
  if (chapterIndex < 0) {
    return {
      book: {
        slug: book.slug as string,
        title: book.title as string,
        author: (book.author || "") as string,
        isbn: (book.isbn || "") as string,
        mrp: (book.mrp || "") as string,
        chapters: chapters.map((c: any) => ({ slug: c.slug as string, title: c.title as string })),
      },
      chapter: null,
      chapterIndex: -1,
      prevChapter: null,
      nextChapter: null,
    };
  }
  const ch = chapters[chapterIndex];
  const prev = chapterIndex > 0 ? { slug: chapters[chapterIndex - 1].slug, title: chapters[chapterIndex - 1].title } : null;
  const next =
    chapterIndex < chapters.length - 1
      ? { slug: chapters[chapterIndex + 1].slug, title: chapters[chapterIndex + 1].title }
      : null;

  return {
    book: {
      slug: book.slug as string,
      title: book.title as string,
      author: (book.author || "") as string,
      isbn: (book.isbn || "") as string,
      mrp: (book.mrp || "") as string,
      chapters: chapters.map((c: any) => ({ slug: c.slug as string, title: c.title as string })),
    },
    chapter: {
      slug: ch.slug as string,
      title: ch.title as string,
      excerpt: (ch.excerpt || "") as string,
      blocks: (ch.blocks || []) as { type: string; text: string }[],
    },
    chapterIndex,
    prevChapter: prev,
    nextChapter: next,
  };
}
