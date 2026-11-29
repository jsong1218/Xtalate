/**
 * The active file id for the current route (redesign §4). Every per-file surface lives under
 * `/f/<file_id>/…`, so the id is the first segment after `/f/`; off that route there is no active
 * file and the answer is `null`, never a guessed or remembered id. One implementation, imported by
 * the layout, the toolbar, the status bar and the drawer host — so the four can never disagree
 * about which file is open.
 */
export function activeFileIdFrom(pathname: string | null | undefined): string | null {
  if (!pathname) return null;
  const match = pathname.match(/^\/f\/([^/?#]+)/);
  return match ? match[1] : null;
}
