import { redirect } from "next/navigation";

/**
 * `/f/[file_id]/analysis` moved into the bench's Analysis drawer (pipeline bench S4). Old links and
 * bookmarks land on the bench with that drawer open; any query they carried comes along.
 */
export default async function AnalysisRedirect({
  params,
  searchParams,
}: {
  params: Promise<{ file_id: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { file_id } = await params;
  const query = new URLSearchParams();
  for (const [key, value] of Object.entries(await searchParams)) {
    if (typeof value === "string") query.set(key, value);
    else if (Array.isArray(value)) for (const v of value) query.append(key, v);
  }
  query.set("drawer", "analysis");
  redirect(`/f/${encodeURIComponent(file_id)}?${query.toString()}`);
}
