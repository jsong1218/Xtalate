"use client";

/**
 * StructureLegend (v1.6 M60-S2, MASTER_SPEC Part 7 §4/§6) — the color↔element legend beside the
 * structure viewer: one row per species present, pairing the swatch with the **element label as
 * text** — color is never the sole carrier (the icon+text a11y rule from `loss/icons.tsx`,
 * extended to the viewer chrome).
 *
 * The legend's element set is derived from the geometry's `species` (the same species the
 * endpoint returns), so completeness against the species present is a tested invariant — the
 * legend can never list an element the file does not have, or omit one it does.
 *
 * The swatch is the **exact** color Mol* renders, read from the hand-held table in
 * `lib/structure/colors.ts` (pipeline bench S4), which a test pins to Mol*'s own palette — so the
 * legend ships without the Mol* color modules and still cannot drift from the pixels.
 */
import { elementColor } from "@/lib/structure/colors";

export { elementColor };

export function StructureLegend({ species }: { species: string[] }) {
  // The endpoint's `species` is one symbol **per atom** (the loader's per-atom type symbols), so
  // the legend dedupes to the unique element set, preserving first-appearance order — one row per
  // element present, never one per atom (a 3-atom H2O lists O + H, not O, H, H).
  const elements = Array.from(new Set(species));
  if (elements.length === 0) return null;
  return (
    <div
      aria-label="Species legend"
      data-testid="structure-legend"
      className="flex flex-wrap gap-x-4 gap-y-1"
    >
      {elements.map((element) => (
        <span
          key={element}
          data-testid={`legend-row-${element}`}
          className="inline-flex items-center gap-1.5 text-xs text-muted"
        >
          {/* Decorative swatch; the element label beside it carries the meaning (never color alone). */}
          <span
            aria-hidden="true"
            data-testid="legend-swatch"
            className="inline-block h-3 w-3 shrink-0 rounded-full border border-line"
            style={{ backgroundColor: elementColor(element) }}
          />
          {element}
        </span>
      ))}
    </div>
  );
}
