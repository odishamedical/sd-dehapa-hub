import BookOverviewClient from "@/components/v3/BookOverviewClient";
import { getGuideBookSummary } from "@/lib/guidesServer";

export default async function V3GuideBookOverviewPage({
  params,
}: {
  params: Promise<{ book: string }>;
}) {
  const { book: bookSlug } = await params;
  const book = getGuideBookSummary(bookSlug);
  return <BookOverviewClient bookSlug={bookSlug} book={book} />;
}
