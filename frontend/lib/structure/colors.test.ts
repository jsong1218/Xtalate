/**
 * The hand-held element color table equals what Mol* renders (pipeline bench S4).
 *
 * This is the only place the Mol* palette is imported outside the viewer's lazy chunk: a test is
 * never bundled, so the guard costs the app nothing and still pins every entry to the theme's
 * default params (saturation 0, lightness +0.2).
 */
import { describe, expect, it } from "vitest";
import { ElementSymbolColors, elementSymbolColor } from "molstar/lib/mol-theme/color/element-symbol.js";
import { Color, getAdjustedColorMap } from "molstar/lib/mol-util/color/color.js";
import type { ElementSymbol } from "molstar/lib/mol-model/structure/model/types.js";
import { DEFAULT_ELEMENT_COLOR, RENDERED_ELEMENT_COLORS, colorStyle, elementColor } from "./colors";

const rendered = getAdjustedColorMap(ElementSymbolColors, 0, 0.2);

describe("element colors", () => {
  it("holds exactly Mol*'s element set", () => {
    expect(Object.keys(RENDERED_ELEMENT_COLORS).sort()).toEqual(Object.keys(ElementSymbolColors).sort());
  });

  it("matches every rendered color", () => {
    for (const symbol of Object.keys(ElementSymbolColors)) {
      expect(RENDERED_ELEMENT_COLORS[symbol], symbol).toBe(rendered[symbol as keyof typeof rendered] as number);
    }
  });

  it("spells colors as Mol* does, including the unknown-element default", () => {
    expect(elementColor("Na")).toBe(Color.toStyle(elementSymbolColor(rendered, "NA" as ElementSymbol)));
    expect(elementColor("Xx")).toBe(Color.toStyle(elementSymbolColor(rendered, "XX" as ElementSymbol)));
    expect(colorStyle(DEFAULT_ELEMENT_COLOR)).toBe("rgb(255, 255, 255)");
  });
});
