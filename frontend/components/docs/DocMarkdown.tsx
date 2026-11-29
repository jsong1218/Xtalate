import Markdown from "react-markdown";
import rehypeSlug from "rehype-slug";
import remarkGfm from "remark-gfm";

/**
 * Renders a committed `docs/*.md` page (slice M34-S1).
 *
 * `remark-gfm` gives the corpus its tables, task lists, and fenced code; `rehype-slug` assigns each
 * heading an `id` from its text, so a `## UNKNOWN_FORMAT` section on the error reference is reachable
 * at `#unknown_format` — exactly the anchor the error envelope's `documentation_url` points at
 * (`{docs_base_url}#{code.lower()}`). That link resolving is what the M34-S1 coverage lint guards.
 *
 * The `prose` classes come from the Tailwind typography plugin, coloured by `prose-xtalate`
 * (`tailwind.config.ts`), which points every prose variable at the app's own tokens: the docs follow
 * the theme and the paper surface like every other page, and code blocks sit on the muted surface in
 * both themes. Loss colors are never used here (this is long-form documentation, not a report).
 */
export function DocMarkdown({ content }: { content: string }) {
  return (
    <article className="prose prose-xtalate max-w-none prose-pre:rounded-md prose-pre:border prose-pre:border-line">
      <Markdown remarkPlugins={[remarkGfm]} rehypePlugins={[rehypeSlug]}>
        {content}
      </Markdown>
    </article>
  );
}
