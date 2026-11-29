import typography from "@tailwindcss/typography";
import type { Config } from "tailwindcss";

/**
 * Tailwind config.
 *
 * The loss-communication palette (MASTER_SPEC Part 7 §4) is defined **once** as `--cb-*` CSS
 * custom properties in `app/globals.css` (D90/token-once rule). Here we only *alias* those
 * variables into Tailwind's color scale so components can write `text-cb-removed` /
 * `bg-cb-assumption-bg` instead of repeating hex — the single source of truth stays the CSS
 * variable, and dark-mode / accessibility tuning happens in one place. Never hard-code a loss
 * color anywhere else.
 */
const config: Config = {
  // Dark mode is selector-driven: the `data-theme="dark"` attribute on <html> (set by the
  // no-flash script in app/layout.tsx and the ThemeProvider) toggles the whole palette. The
  // attribute itself follows `prefers-color-scheme` by default (three-state system/light/dark
  // control, persisted as `xtalate-theme`, D-B7); Tailwind keys off the attribute, not the media
  // query (see globals.css, which overrides D96).
  darkMode: ["selector", ':root[data-theme="dark"]'],
  content: [
    "./app/**/*.{ts,tsx}",
    "./components/**/*.{ts,tsx}",
    "./lib/**/*.{ts,tsx}",
  ],
  theme: {
    // Radius scale (redesign §9): 2 / 4 / 6 px, from the `--radius-*` tokens in globals.css.
    // Deliberately *replaces* Tailwind's default so `rounded-lg` and larger do not exist; `full` is
    // kept for status dots and progress tracks only (lib/designScale.test.ts polices the rest).
    borderRadius: {
      none: "0",
      sm: "var(--radius-1)",
      DEFAULT: "var(--radius-2)",
      md: "var(--radius-3)",
      full: "9999px",
    },
    extend: {
      // Type scale (redesign §9): 11–24 px. UI sizes use 1.4 line height, the two prose sizes
      // (`base`, `md`) 1.55. Components never write an arbitrary `text-[Npx]`.
      fontSize: {
        xs2: ["11px", { lineHeight: "1.4" }],
        xs: ["12px", { lineHeight: "1.4" }],
        sm: ["13px", { lineHeight: "1.4" }],
        base: ["14px", { lineHeight: "1.55" }],
        md: ["16px", { lineHeight: "1.55" }],
        lg: ["20px", { lineHeight: "1.4" }],
        xl: ["24px", { lineHeight: "1.4" }],
      },
      fontFamily: {
        // IBM Plex via next/font/local (redesign D-B6, reversing D-R7): `app/fonts.ts` sets the
        // `--font-*` variables on <html>; each stack falls back to the system families and ends at
        // the generic. Preflight applies `sans` to <html>; `DataValue` applies `mono`; `serif` is
        // for the stage-5 editorial register and the wordmark only.
        sans: ["var(--font-sans)", "ui-sans-serif", "system-ui", "sans-serif"],
        mono: [
          "var(--font-mono)",
          "ui-monospace",
          "SF Mono",
          "SFMono-Regular",
          "Menlo",
          "Consolas",
          "monospace",
        ],
        serif: ["var(--font-serif)", "Iowan Old Style", "Palatino Linotype", "Georgia", "serif"],
      },
      colors: {
        // Semantic surface chrome — the neutral tokens every page is built from (globals.css).
        // Components write `bg-surface` / `text-body` / `border-line` instead of `bg-white` /
        // `text-slate-900`, so one theme flip re-skins the app. Single source of truth is the CSS var.
        //
        // NB: Tailwind shares a color key across bg-/text-/border-, so the keys are chosen to be
        // collision-free per role: text uses strong/body/muted/faint, backgrounds surface/raised/well,
        // borders line/line-soft/line-strong. (The CSS var it points at keeps its role-descriptive
        // name, e.g. the `strong` key → `--text-strong`.)
        surface: "var(--surface)", // bg-surface   ← page/panel (was bg-white)
        raised: "var(--surface-raised)", // bg-raised    ← subtle raised/hover (was bg-slate-50)
        well: "var(--surface-muted)", // bg-well      ← inert chip fill (was bg-slate-100/200)
        line: "var(--border-default)", // border-line  ← default hairline (was border-slate-200/300)
        "line-soft": "var(--border-subtle)", // border-line-soft ← faint divider (was slate-100)
        "line-strong": "var(--border-strong)", // border-line-strong ← selected outline (was slate-900)
        strong: "var(--text-strong)", // text-strong  ← headings (was text-slate-900/800)
        body: "var(--text-body)", // text-body    ← paragraph (was text-slate-700)
        muted: "var(--text-muted)", // text-muted   ← secondary (was text-slate-600)
        faint: "var(--text-faint)", // text-faint   ← hints/meta (was text-slate-500/400)
        inverse: "var(--inverse)", // bg-inverse   ← neutral filled button (was bg-slate-900)
        "inverse-fg": "var(--inverse-fg)", // text-inverse-fg ← text on it (was text-white there)
        "inverse-hover": "var(--inverse-hover)", // hover:bg-inverse-hover (was hover:bg-slate-700)
        accent: "var(--accent)", // bg-accent    ← forward-action accent (S3)
        "accent-fg": "var(--accent-fg)",
        "accent-hover": "var(--accent-hover)",
        // The accent used as text — links, the active-tab label (UI redesign S1, D243). A separate
        // token from the fill because teal-as-text on the dark surface needs a lighter tone
        // (`--accent-text` in globals.css) than the button fill can give.
        "accent-text": "var(--accent-text)", // text-accent-text ← links / active tab
        // Workbench chrome bands (v2.0 addendums Task 6): the toolbar, source/inspector rails, main
        // panel, and status bar each get their own step so the shell reads as distinct regions
        // instead of one flat `bg-surface`. Single source of truth is the CSS var in globals.css.
        wb: {
          toolbar: "var(--wb-toolbar)", // bg-wb-toolbar
          rail: "var(--wb-rail)", // bg-wb-rail
          panel: "var(--wb-panel)", // bg-wb-panel
          status: "var(--wb-status)", // bg-wb-status
          hairline: "var(--wb-hairline)", // border-wb-hairline
        },
        // Stage-state tokens (redesign §9): the folded "done" row fill and the current-stage rule.
        stage: {
          done: "var(--stage-done-bg)", // bg-stage-done
          current: "var(--stage-current-line)", // border-stage-current
        },
        cb: {
          // Foreground / icon colors, one per §4 meaning.
          preserve: "var(--cb-preserve)",
          "absent-format": "var(--cb-absent-format)",
          "absent-file": "var(--cb-absent-file)",
          removed: "var(--cb-removed)",
          assumption: "var(--cb-assumption)",
          warning: "var(--cb-warning)",
          fail: "var(--cb-fail)",
          "fail-solid": "var(--cb-fail-solid)",
          skipped: "var(--cb-skipped)",
          repair: "var(--cb-repair)", // ⟳ "Modified on request" (v1.7 M66-S3, D257)
          // Tinted backgrounds for the panel rows (kept AA against the foregrounds above).
          "preserve-bg": "var(--cb-preserve-bg)",
          "removed-bg": "var(--cb-removed-bg)",
          "assumption-bg": "var(--cb-assumption-bg)",
          "warning-bg": "var(--cb-warning-bg)",
          "fail-bg": "var(--cb-fail-bg)",
          "repair-bg": "var(--cb-repair-bg)",
          // The viewer's bonds-heuristic badge (M63-S2, D241): amber notice, distinct from the §4
          // palette; both values are AA-guarded tokens in globals.css (never a hard-coded hue).
          "bonds-bg": "var(--bonds-bg)",
          "bonds-fg": "var(--bonds-fg)",
        },
      },
      // `prose-xtalate` (S6, D310): the typography plugin's prose palette pointed at the app's own
      // tokens, so the docs follow `data-theme` and the paper surface like every other page instead
      // of carrying a separate slate palette with a `dark:prose-invert` flip. Every pair is one the
      // contrast test already guards (body/strong/muted on surface and on surface-muted).
      typography: {
        xtalate: {
          css: {
            "--tw-prose-body": "var(--text-body)",
            "--tw-prose-headings": "var(--text-strong)",
            "--tw-prose-lead": "var(--text-muted)",
            "--tw-prose-links": "var(--accent-text)",
            "--tw-prose-bold": "var(--text-strong)",
            "--tw-prose-counters": "var(--text-muted)",
            "--tw-prose-bullets": "var(--border-strong)",
            "--tw-prose-hr": "var(--border-default)",
            "--tw-prose-quotes": "var(--text-strong)",
            "--tw-prose-quote-borders": "var(--border-default)",
            "--tw-prose-captions": "var(--text-muted)",
            "--tw-prose-kbd": "var(--text-strong)",
            "--tw-prose-kbd-shadows": "var(--border-default)",
            "--tw-prose-code": "var(--text-strong)",
            "--tw-prose-pre-code": "var(--text-body)",
            "--tw-prose-pre-bg": "var(--surface-muted)",
            "--tw-prose-th-borders": "var(--border-default)",
            "--tw-prose-td-borders": "var(--border-subtle)",
          },
        },
      },
    },
  },
  // The docs site (M34-S1) renders the committed `docs/` Markdown corpus; the typography plugin's
  // `prose` classes style headings, tables, and code blocks without hand-classing each element. Loss
  // colors stay the `--cb-*` variables above — typography only touches long-form doc prose.
  plugins: [typography],
};

export default config;
