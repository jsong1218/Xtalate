/**
 * The per-file workspace wrapper (pipeline bench S1).
 *
 * Every `/f/[file_id]` route renders inside this plain column. The bench shell owns everything
 * around it: the `WorkbenchLayout` holds the one `<main>`, the Sources rail on the left, and the
 * right-hand `DrawerHost` (Structure · Raw · Provenance · Analysis). The workspace tab strip and the
 * "coming later" seams that used to sit here are gone; per-file navigation lives in the Toolbar's
 * "File actions" nav and in the drawers.
 */
export default function WorkspaceLayout({ children }: { children: React.ReactNode }) {
  return <div className="min-w-0">{children}</div>;
}
