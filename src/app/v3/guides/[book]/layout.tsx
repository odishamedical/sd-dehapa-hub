import type { Metadata } from "next";
import guidesCatalog from "@/data/guides_catalog.json";
import { V3_TIER1_BOOKS } from "@/data/v3Books";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ book: string }>;
}): Promise<Metadata> {
  const { book: bookSlug } = await params;
  const book = (guidesCatalog as any[]).find((b) => b.slug === bookSlug);
  const meta = V3_TIER1_BOOKS.find((b) => b.slug === bookSlug);

  if (!book) {
    return { title: "DEHAPA Health Library | Free Medical Guides" };
  }

  const title = `${book.title} by ${book.author} | Free Online Book | DEHAPA`;
  const description = `${book.subtitle || book.title}. Read ${book.chapters?.length || 0} free chapters online on DEHAPA Health Library. ISBN ${book.isbn}. Published by Shyam Dash Creation.`;

  return {
    title,
    description,
    openGraph: {
      title,
      description,
      type: "book",
      images: meta?.front ? [{ url: `https://www.dehapa.com${meta.front}`, alt: book.title }] : undefined,
    },
  };
}

export default function V3GuideBookLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
