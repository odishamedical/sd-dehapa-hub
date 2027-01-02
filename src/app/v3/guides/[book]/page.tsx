import { notFound } from "next/navigation";
import BookOverviewClient from "@/components/v3/BookOverviewClient";
import { getGuideBookSummary } from "@/lib/guidesServer";
import { isLibrarySlugPublic } from "@/lib/v3PublicConfig";

export const dynamic = "force-dynamic";

export default async function V3GuideBookOverviewPage({
  params,
}: {
  params: Promise<{ book: string }>;
}) {
  const { book: bookSlug } = await params;
  const isPublic = await isLibrarySlugPublic(bookSlug);
  if (!isPublic) {
    notFound();
  }
  const book = getGuideBookSummary(bookSlug);
  return <BookOverviewClient bookSlug={bookSlug} book={book} />;
}
