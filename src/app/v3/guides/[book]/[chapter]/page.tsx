import { notFound } from "next/navigation";
import ChapterReaderClient from "@/components/v3/ChapterReaderClient";
import { getGuideChapterPayload } from "@/lib/guidesServer";
import { isLibrarySlugPublic } from "@/lib/v3PublicConfig";

export const dynamic = "force-dynamic";

export default async function V3GuideChapterReaderPage({
  params,
}: {
  params: Promise<{ book: string; chapter: string }>;
}) {
  const { book: bookSlug, chapter: chapterSlug } = await params;
  const isPublic = await isLibrarySlugPublic(bookSlug);
  if (!isPublic) {
    notFound();
  }
  const payload = getGuideChapterPayload(bookSlug, chapterSlug);
  return <ChapterReaderClient bookSlug={bookSlug} payload={payload} />;
}
