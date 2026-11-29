/**
 * The element → color table the structure viewer draws (pipeline bench S4; redesign §14).
 *
 * The viewer colors atoms with Mol*'s `element-symbol` theme at its default params (saturation 0,
 * lightness +0.2). Importing Mol*'s palette just to color a legend swatch pulled the Mol* color
 * modules into every bundle that showed a legend, so the table is held here by hand: the rendered
 * value for each element, keyed by Mol*'s normalized **uppercase** symbol (`NA`, `CL`). Keeping it
 * honest is a test's job, not a reader's: `colors.test.ts` imports the Mol* palette (test-only) and
 * asserts this table equals it entry for entry, so the legend and the pixels cannot drift.
 */

/** Rendered `element-symbol` colors (default params), as 0xRRGGBB, keyed by uppercase symbol. */
export const RENDERED_ELEMENT_COLORS: Readonly<Record<string, number>> = {
  H: 0xffffff, D: 0xffffca, T: 0xffffaa, HE: 0xe3ffff, LI: 0xd68aff, BE: 0xcdff1f, B: 0xffbfbf, C: 0x999999,
  N: 0x4259ff, O: 0xff2618, F: 0x9aea5a, NE: 0xbdedff, NA: 0xb566fd, MG: 0x95ff1f, AL: 0xc9b0b0, SI: 0xfbd2aa,
  P: 0xff8a14, S: 0xffff3e, CL: 0x37fb2e, AR: 0x8adbed, K: 0x994ade, CA: 0x4eff1e, SC: 0xf0f0f0, TI: 0xc9ccd1,
  V: 0xb0b0b5, CR: 0x94a3d1, MN: 0xa683d1, FE: 0xeb703c, CO: 0xfb9aaa, NI: 0x5cda5a, CU: 0xd3893c, ZN: 0x8689ba,
  GA: 0xcc9898, GE: 0x6f9898, AS: 0xc78aed, SE: 0xffab17, BR: 0xb13431, KR: 0x67c2db, RB: 0x7a37ba, SR: 0x2cff1e,
  Y: 0x9fffff, ZR: 0x9eeaea, NB: 0x7dccd3, MO: 0x5fbfbf, TC: 0x46a8a8, RU: 0x319998, RH: 0x1f8695, PD: 0x18728e,
  AG: 0xcacaca, CD: 0xffe399, IN: 0xb07e7c, SN: 0x6f8989, SB: 0xa86cbf, TE: 0xdf8312, I: 0x9e179e, XE: 0x9e179e,
  CS: 0x612199, BA: 0x24d318, LA: 0x7bdeff, CE: 0xffffd1, PR: 0xe3ffd1, ND: 0xd1ffd1, PM: 0xadffd1, SM: 0x99ffd1,
  EU: 0x6dffd1, GD: 0x54ffd1, TB: 0x43ffd1, DY: 0x37ffd1, HO: 0x2affa6, ER: 0x27f17e, TM: 0x24de5c, YB: 0x22c942,
  LU: 0x1fb52f, HF: 0x5accff, TA: 0x5ab0ff, W: 0x339de0, RE: 0x3486b5, OS: 0x326fa0, IR: 0x255d90, PT: 0xdadaea,
  AU: 0xffdb31, HG: 0xc2c2da, TL: 0xb05d56, PB: 0x60626a, BI: 0xa858bf, PO: 0xb6650e, AT: 0x7e584d, RN: 0x4c8ba0,
  FR: 0x4b0c6f, RA: 0x18860f, AC: 0x7bb5ff, TH: 0x29c4ff, PA: 0x28abff, U: 0x2898ff, NP: 0x2889ff, PU: 0x2974ff,
  AM: 0x6065fd, CM: 0x8365ed, BK: 0x9458ed, CF: 0xab41de, ES: 0xbe2ede, FM: 0xbe2dc4, MD: 0xbe21b0, NO: 0xc82190,
  LR: 0xd21b6f, RF: 0xd71c62, DB: 0xdc1c57, SG: 0xe51d4d, BH: 0xec1d40, HS: 0xf21e36, MT: 0xf71e2e, DS: 0xffffff,
  RG: 0xffffff, CN: 0xffffff, UUT: 0xffffff, FL: 0xffffff, UUP: 0xffffff, LV: 0xffffff, UUH: 0xffffff,
};

/** What Mol*'s theme draws an element missing from its table as. */
export const DEFAULT_ELEMENT_COLOR = 0xffffff;

/** `rgb(r, g, b)`, spelled exactly as Mol*'s `Color.toStyle` spells it. */
export function colorStyle(hex: number): string {
  return `rgb(${(hex >> 16) & 255}, ${(hex >> 8) & 255}, ${hex & 255})`;
}

/**
 * The CSS color the viewer draws `element` as (unknown → the theme default). Species strings from
 * the geometry endpoint are mixed-case, so they are uppercased to Mol*'s keys before lookup.
 */
export function elementColor(element: string): string {
  return colorStyle(RENDERED_ELEMENT_COLORS[element.toUpperCase()] ?? DEFAULT_ELEMENT_COLOR);
}
