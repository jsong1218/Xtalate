import { redirect } from "next/navigation";

/**
 * Redirect (pipeline bench S2, D306): the Convert tab became stages 3–5 of the file bench. A
 * bookmarked `/f/[file_id]/convert?job=…` opens that job on the bench; a bare `/convert` opens the
 * bench with the target stage expanded. Every other query parameter is carried across.
 */
export default async function ConvertRedirect({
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
  if (!query.has("job") && !query.has("stage")) query.set("stage", "3");
  redirect(`/f/${encodeURIComponent(file_id)}?${query.toString()}`);
}
