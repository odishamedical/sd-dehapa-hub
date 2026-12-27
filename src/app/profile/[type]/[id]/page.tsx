import { redirect } from "next/navigation";

const VALID_TYPES = new Set(["doctor", "hospital", "lab", "pharmacy", "ambulance"]);

export default async function LegacyProfileRedirect({
  params,
}: {
  params: Promise<{ type: string; id: string }>;
}) {
  const { type, id } = await params;
  const normalized = (type || "").toLowerCase();
  if (VALID_TYPES.has(normalized)) {
    redirect(`/${normalized}/${id}`);
  }
  redirect(`/doctor/${id}`);
}
