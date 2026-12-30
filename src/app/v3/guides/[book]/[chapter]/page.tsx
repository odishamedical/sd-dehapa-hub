import ChapterReaderClient from "@/components/v3/ChapterReaderClient";
import { getGuideChapterPayload } from "@/lib/guidesServer";

export default async function V3GuideChapterReaderPage({
  params,
}: {
  params: Promise<{ book: string; chapter: string }>;
}) {
  const { book: bookSlug, chapter: chapterSlug } = await params;
  const payload = getGuideChapterPayload(bookSlug, chapterSlug);
  return <ChapterReaderClient bookSlug={bookSlug} payload={payload} />;
}
