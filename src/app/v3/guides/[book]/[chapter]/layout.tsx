import type { Metadata } from "next";
import guidesCatalog from "@/data/guides_catalog.json";
import { V3_TIER1_BOOKS } from "@/data/v3Books";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ book: string; chapter: string }>;
}): Promise<Metadata> {
  const { book: bookSlug, chapter: chapterSlug } = await params;
  const book = (guidesCatalog as any[]).find((b) => b.slug === bookSlug);
  const chapter = book?.chapters?.find((c: any) => c.slug === chapterSlug);
  const meta = V3_TIER1_BOOKS.find((b) => b.slug === bookSlug);

  if (!book || !chapter) {
    return { title: "DEHAPA Health Library | Medical Chapter" };
  }

  const title = `${chapter.title} — ${book.title} | DEHAPA Health Library`;
  const description =
    chapter.excerpt ||
    `Read ${chapter.title} from ${book.title} by ${book.author} on DEHAPA Health Library. Includes clinical guidance, Myth vs. Fact, Red Flags & FAQs.`;

  return {
    title,
    description,
    openGraph: {
      title,
      description,
      type: "article",
      images: meta?.front ? [{ url: `https://www.dehapa.com${meta.front}`, alt: book.title }] : undefined,
    },
  };
}

export default function V3GuideChapterLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
