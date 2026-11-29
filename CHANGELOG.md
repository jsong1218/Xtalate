# Changelog

All notable changes to Xtalate are recorded here. The format follows
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and the project adheres to
[Semantic Versioning](https://semver.org/spec/v2.0.0.html).

The canonical **schema version** is tracked separately from the package version and moves under its
own rules (see [Versioning and stability](README.md#versioning)). It is `2.0.0` in code
as of the v2.0 release — the constant-N invariant lifted behind a real `1.0.0 → 2.0.0` migration (it
held at `1.0.0` from the v1.0 contract freeze through v1.8). The *package* version reached `1.0.0` at
the v1.0 release and `2.0.0` at v2.0; objects written by earlier releases carry their original
`schema_version` (`0.1.0` or `1.0.0`) and are loaded forward through the migration chain
(`0.1.0 → 1.0.0 → 2.0.0`). Every release entry — and the `[Unreleased]` section that accrues the next one — carries
a required **`Schema version:`** line stating the canonical `schema_version` it ships; a guard
(`tests/test_changelog_schema_version.py`) fails CI if that line drifts from
`xtalate.schema.SCHEMA_VERSION`.

## [Unreleased]

Schema version: 2.0.0

### Added

- Validation compares constraints (selective dynamics), occupancies, space group and image flags by value where both formats carry them (`structural_fidelity` check).
- `select_frames` repair operation (`start`/`stop`/`step`), exposed as `xtalate convert --frames START:STOP[:STEP]` and through the API `repairs` field. A range that selects zero frames is refused (`MALFORMED_REQUEST` over the API, a usage error on the CLI) rather than producing an empty file.
- `xtalate convert --dry-run` (strict-mode refusals are predicted from predicted loss and parse warnings only, not recovery-time loss); `xtalate scenarios [SCENARIO] [--json]`; target format inferred from the `-o` extension when unambiguous (not from `-o -`); refusals print ready-to-copy `--recover scenario=choice` lines.
- CLI: multiple / glob / directory inputs into `-o DIR`; `-` for stdin (with `--from`/`--format`) and stdout; `--quiet` on every subcommand and `--verbose` (stage notes on stderr, `convert` only); frame progress on stderr (TTY only) for streamed conversions; optional shell completion via `pip install "xtalate[completion]"`.
- API: `options.dry_run` on `POST /v1/convert` (single convert only; `POST /v1/batch/convert` refuses it with `400 MALFORMED_REQUEST`, in the shared options and in a per-file override); ETag, `Cache-Control` and `304 Not Modified` on `/v1/capabilities`, `/v1/capabilities/{format}`, `/v1/plugins` and `/v1/limits`.

### Changed

- **Redesign foundation (pipeline bench S0).** The Web UI now self-hosts IBM Plex Sans, Mono and
  Serif through `next/font/local` (Latin subset, no runtime fetch; reverses the system-only font
  stack), fixes a 11–24 px type scale, a 4–32 px spacing scale and 2/4/6 px radii guarded by a source
  lint, routes every icon through one Lucide seam (`Icon` / `IconButton`), and **follows the operating
  system's colour scheme by default** with a three-state System · Light · Dark control (an explicit
  choice is still remembered; reverses the dark-first default); with light now the default surface, `--cb-preserve` (#14793a to
  #127036) and `--text-faint` were darkened slightly to meet WCAG AA 4.5:1 (same hue, pinned by the
  contrast tests). A light "paper" surface and print
  rules are in place for the report stage, a bundle-size budget (bench shell ≤ 250 kB gzipped, fonts
  ≤ 160 kB) runs in CI, and six new `components/ui` primitives (`Kbd`, `Disclosure`, `Select`,
  `KeyValueStrip`, `Table`, `Sheet`) are ready for the ledger. Presentation-only: no `/v1`,
  report-shape, scientific-core or format change.
- **The bench shell and its drawers (pipeline bench S1).** The per-file workbench tabs, the
  Inspector column and the future-seams placeholders are replaced by one right-hand drawer host: a
  "Drawers" tab strip (Structure, Raw, Provenance, Analysis) opening at most one resizable drawer
  (pointer or keyboard). The open drawer is in the URL (`?drawer=`), so a reload or a shared link
  reopens it; below 1024 px it is a modal sheet. The landing's separate recents strip is gone (the
  Sources rail is the one recents list).
- **One page per file: the five-stage ledger (pipeline bench S2).** `/f/[file_id]` shows a sticky
  strip of five stages (Source, Contents, Target, Decisions, Report) over a ledger of the same five,
  each a heading disclosure. The current stage is derived from what the server reported, never from
  local progress; `?stage=` picks the open row without adding history entries. The Target stage's
  pre-flight prediction is a field table (Field / Prediction / Why). `/f/[id]/convert` redirects
  to the Target stage.
- **Decisions and Report as ledger stages (pipeline bench S3).** Recovery decisions are answered on
  stage 4, and stage 5 renders the Conversion Report and Validation Report as one outcome field table
  (Field / Outcome / Detail / Residual) in the same row order as the prediction, under a headline that
  states the outcome first. The table groups by outcome or category and filters by outcome; filtering
  hides rows from view only. The report stage prints on a light paper surface.
- **The drawers are filled (pipeline bench S4).** Structure shows the source on the bench and
  Output / Compare beside a report; Raw shows the first 64 KiB this browser uploaded, and says so
  when it has none; Provenance shows the record's provenance and Assumptions, or the file's identity
  before a conversion. The old `/structure` and `/analysis` routes open their drawers.
- **Batch conversion on the bench (pipeline bench S5).** Ticking two or more files in the Sources rail
  turns the Target stage into batch mode: one target, a per-file pre-flight table, and one batch job
  that makes no choice for any file. `/b/[job_id]` lists each file's outcome with a Resolve link for a
  paused file, a zip of the outputs that lists every file it leaves out and why, and a CSV export.
- **Shortcuts, the history/formats/docs reskin, and the closing sweep (pipeline bench S6).** Every
  keyboard shortcut is defined in one table, and `?` opens a sheet generated from it. Single keys are
  ignored while typing in a field. History, Formats and Docs use the bench's tokens and type scale
  (the docs follow the light/dark theme), and the design-scale lint now also forbids type above 24 px.
  A new published page, *Reading a report*, defines every prediction, outcome and glyph the field
  table uses, and a test fails if the interface's labels drift from it. Presentation-only throughout
  S1–S6: no `/v1`, report-shape, schema, scientific-core or format change; every earlier route still
  resolves.
- **The Web UI is rebuilt as a desktop-style scientific workbench (VESTA/OVITO-inspired), and the
  Conversion Report stays the hero.** The centered single-column pages are replaced by a persistent
  shell — a top toolbar, a collapsible Sources rail, a tabbed center where **Report** leads
  (Structure/Convert/Analysis/Compare are peer tabs, so the 3D viewer is a first-class panel, never
  the whole stage), a collapsible Inspector, and a status bar. This is **presentation-only**: every
  existing route is retained and wrapped in the shell (no bookmark 404s, deep links preserved), and
  there is **no `/v1`, report-shape, scientific-core, or format change**. The marketing landing is
  replaced by a workbench empty state — a dropzone plus a "Try a sample" grid (monochrome format
  glyphs, no emoji) and recents. Below their breakpoints the Sources rail and Inspector collapse to
  keyboard- and screen-reader-operable overlays and the toolbar verbs condense into an overflow
  disclosure; the center is never hidden. (D300.)
- **The default theme is now Steel (dark-first); a neutral-gray desktop theme is the light toggle.**
  The existing `data-theme` mechanism and every `--cb-*` loss token are preserved — a persisted user
  choice still wins — and the token-level AA contrast guard (`globals.contrast.test.ts`) is extended
  to the new chrome-on-surface pairs so both themes stay WCAG AA (color is never the sole carrier of
  meaning: loss states remain icon + text). (D300.)
- Unit constants live in one module (`xtalate._constants`) with their provenance. QE's Bohr radius and the VASP kbar factor keep the values their goldens are pinned to (QE's own constant; CODATA 2014), documented beside the CODATA 2018 values.
- The service spools uploads to disk and streams eligible conversions, so peak memory no longer grows with trajectory length (the temp disk needs about 2x `XTALATE_MAX_UPLOAD_BYTES` free per concurrent job); ASE and h5py are imported only when a format needs them; NumPy replaces per-atom Python loops in validation and the LAMMPS dump and XDATCAR parsers (measured parser gains are small, about 3 percent on the 10k benchmarks). The vasprun parser keeps its per-row loop: a bulk NumPy pass measured about 6 percent slower there and was reverted, so the 10k vasprun benchmark runs at its earlier speed (about 6.0 s); its lower peak memory (about 0.23 to 0.19 GiB) comes from the lazy ASE and h5py imports, not from the parser; ASE databases are decoded once per row in batch.
- Batch conversion of a multi-row ASE database counts rows with an id-only probe and no longer decodes every row first; a multi-row `.db` whose whole-container detection parse used to fail now fans out into per-row entries (an undecodable row fails as its own entry, readable rows convert) instead of reporting one failed entry.
- CLI: a directory that is not a recognised source directory now fans out per file; a file of unknown format exits 4 with a `parse error [UNKNOWN_FORMAT]` summary line.
- DeePMD goldens were regenerated at schema `2.0.0` (only the parse note changed).

### Fixed

- **Output-changing:** stress read from and written to extXYZ, ASE `.traj` and ASE database files is no longer negated. ASE's `get_stress()` is tension-positive, the same convention as Xtalate's canonical stress, so values now pass through unchanged. Files written by earlier Xtalate versions carry the opposite sign: previously written extXYZ / `.traj` / ASE-db stress is not corrected in place; re-convert from the original source file with this version (or negate the stress column) to obtain the corrected sign. The `ambiguous_stress_convention` recovery scenario now offers `tension_positive` and `compression_positive`; the old `ase_sign_convention` choice is refused as not offered (its old meaning, "negate", would now be wrong for ASE files, so it is not silently reinterpreted). A ground-truth test (ASE EMT on copper) pins the sign.
- extXYZ output now declares that per-atom arrays are written with 8 decimal places; the pre-flight warns (`NUMERIC_PRECISION_LIMITED`) and validation uses the matching bound instead of zero.
- LAMMPS data/dump writers name their box thresholds once (tilt `1e-12` Å, upper-triangle `1e-8` Å) and report any non-zero component written as zero (`TILT_BELOW_THRESHOLD_DROPPED`) instead of dropping it silently. Files that converted before still convert.
- H5MD files without a `boundary` attribute no longer default to fully periodic: a new `ambiguous_periodicity` recovery scenario (`periodic` / `non_periodic`) asks. DeePMD systems honour the `nopbc` marker file, and the exporter writes it.
- The mass-fill Assumption now names its real source: standard atomic weights from ASE's table (`ase.data.atomic_masses`).
- The H5MD kJ/mol energy factor was wrong from the 9th significant digit; it is now derived from CODATA constants.
- `--recover missing_lattice=non_periodic` was offered but the engine had no such branch and silently applied a bounding box; it now refuses with a clear error instead.
- **Two coverage-guided-fuzzing crashes hardened into refusals, not silent exceptions.** A POSCAR
  whose atom-count line sums to zero (e.g. `H O` species with counts `0 0`) crashed in the
  Cartesian-conversion matmul instead of being refused; `PoscarParser` now raises `POSCAR_MALFORMED`
  before that step. A vasprun.xml declaring an XML encoding Python's codec registry does not
  recognize (e.g. `encoding="I-9-O8S581"`) crashed with a raw `LookupError` from `ElementTree`
  instead of the parser's own error contract; `VasprunParser` now catches `LookupError` alongside
  `ET.ParseError` and raises `VASPRUN_MALFORMED_XML`. Both were found by the ClusterFuzzLite harness
  (D295) and are covered by new fuzz seeds and unit tests; neither changes any successful parse.
- `species_map` is now settable through `--recover` (quoted, e.g. `--recover "missing_species=species_map,species=1:Si 2:O"`), and refusal guidance prints it ready to copy.
- CIF and other occupancy-capable targets silently dropped site occupancies during engine conversions while the report listed them as preserved. This is a pre-existing defect (since site occupancy became a first-class field in 1.0.0): the engine's write plan rebuilt each frame without the field. CIF output now carries the `_atom_site_occupancy` column, a site whose occupancy is unknown (`?`) stays unknown, and the `structural_fidelity` check now actually compares the column. A short occupancy, image-flag or constraint array in a re-read output now fails that check instead of crashing validation.
- `--dry-run` (and the API's `dry_run`) now predicts the refusal a real run would raise when the target format cannot state a value (`UNREPRESENTABLE_VALUE`, e.g. per-axis periodicity written to `deepmd_npy`) instead of reporting that the conversion would complete. Its fan-out summary says `would refuse` for a predicted refusal rather than `needs recovery`.
- `convert` with several inputs no longer overwrites one of its own inputs (e.g. `convert in/ -o in --to extxyz` with `in/a.extxyz` present): such a run is refused as a usage error (exit 1) before anything is written. Other existing files in `-o DIR` are still overwritten.

### Security

- **Upgraded `vitest` (and the transitive `@vitest/mocker`) to ≥ 4.1.11**, clearing the two open
  Dependabot alerts for the path-traversal / arbitrary-file-read advisory (GHSA-82fw-gwwq-j7x9) via
  the mocker's redirect handling. `vitest` is a frontend **dev** dependency — the advisory never
  reached runtime, published artifacts, or the hosted demo; no product behaviour changes.

_The next release accrues here._

## [2.0.0] — 2026-09-20

Schema version: 2.0.0

v2.0 — **"Schema 2.0.0 — Variable-N and H5MD"** — does not so much add a feature as **retire a
refusal**. For five versions the ladder told a class of users "this trajectory is real and we cannot
represent it — here is exactly why" (a `ParseError` with a `recovery_hint`, never truncation or
padding); v2.0 is the payment. The canonical schema's constant-N invariant is lifted behind a real
`1.0.0 → 2.0.0` migration — each frame now carries its own atom count — so grand-canonical,
deposition, reactive, and mixed-composition trajectories become first-class, and **H5MD** arrives as
the first binary container that expresses a varying particle number natively. The engine, SDK, and
reports were audited per-frame-N, the whole change was proven at corpus scale, and the refusal
"evidence file" the ladder kept open since v1.3 is closed as committed test assets. The one breaking
change — per-atom custom arrays relocated from root `user_metadata.custom_per_atom` onto each
`frame.custom_per_atom` — is bundled into this single major; constant-N work is byte-identical and the
`/v1`, report, and CLI surfaces are unchanged. See the [migration guide](docs/MIGRATION.md): for most
users a major is a `pip install -U`, because stored objects migrate forward on load. Package `2.0.0`
on schema `2.0.0`; the git tag and publish are the maintainer's manual, nightly-green-gated step (D52).

### Added

- **H5MD read *and* write — the thirteenth first-party format and the first binary variable-N container
  (M74).** Xtalate now reads and writes the community HDF5 interchange layout: `/particles/<group>`
  positions, species, velocities, forces, masses, charges, and box (fixed-in-time or time-dependent,
  cuboid shorthand or full 3×3), plus `/observables`. Its per-step VLEN layout expresses a trajectory
  whose atom count changes frame to frame, so a variable-N source round-trips through H5MD natively.
  Units are laundered at the boundary: a recognized `unit` attribute converts to canonical units and
  is recorded in `provenance.source_units`; an **unknown** unit is passed through verbatim with an
  `H5MD_UNKNOWN_UNIT` warning; an **absent** unit is passed through verbatim without claiming
  canonical units (**P3**). The `potential_energy` observable maps to `electronic.total_energy`;
  every other observable is carried verbatim into `user_metadata.custom_per_frame` under an
  `h5md:<name>` key (round-tripping back on export — nothing is dropped, **P1**). A file carrying
  more than one `/particles` subgroup is **refused** (`H5MD_MULTIPLE_PARTICLE_GROUPS`, naming the
  groups) rather than silently narrowed to one; a torn tail is recoverable via
  `truncate_at_last_valid_frame`. The parser is frame-lazy (peak memory tracks the resident frame,
  not the frame count, proven at 10⁴ frames). Adds one isolated runtime dependency, `h5py`, confined
  to the H5MD parser/exporter by an import-linter contract. **Schema stays `2.0.0`.**

### Changed

- **Canonical schema major `1.0.0 → 2.0.0`: the constant-N invariant is lifted.** A
  `CanonicalObject`'s frames may now differ in atom count; the object-level cross-frame N check is
  removed and each frame validates its own N against its own per-atom arrays. This is a change on the
  schema axis of the two-axis SemVer promise — **the product package version is unchanged** (the
  product flip is a later v2.0 milestone).
- **`custom_per_atom` relocated from root `user_metadata` onto each `frame`.** A per-atom column's
  first dimension is a *frame's* atom count, which is no longer an object-level quantity, so the
  container lives on the frame it describes. `custom_per_frame` (first dim = frame count) and
  `custom_global` are unchanged and stay on root `user_metadata`. The Capability-Matrix / report /
  `vocabulary.json` identifier for the category stays the string `user_metadata.custom_per_atom` (an
  opaque category key), so constant-N conversion output is byte-identical and the published vocabulary
  is untouched.

- **The engine, SDK, and reports now answer "which frame's N?" everywhere (M73).** Validation
  applies its species-reorder permutation map *per frame*, against each frame's own atom count — a
  map sized to one frame falls back to identity on a differently-sized frame rather than crashing, so
  a variable-N trajectory validates frame-by-frame (M73-S1). The streaming SDK moved
  `custom_per_atom` off `StreamHeader` onto each `StreamFrame.frame` (a per-frame quantity belongs on
  the frame it describes), completing the M72 relocation on the streaming path and re-proving the
  identity theorem — streamed report equals materialized report, byte for byte — under variable N
  (M73-S2). The Capability Matrix gained a `supports_variable_atom_count` axis: a constant-N target
  format declares it `False` and refuses a variable-N source at pre-flight with a `frame_selection`
  recovery offer, before any bytes are written (M73-S3, **P5**).
- **A multi-row ASE `.db` reads through as one variable-N object, and mixed-composition assembles
  are validated whole (M73-S5).** With the constant-N invariant lifted, a multi-row `.db` is a sound
  Canonical Object: each row maps to a frame at its own atom count, with every per-row key-value /
  data / calculator carry landing per-frame (None-padded across the rows). The single-file
  `ASEDB_MULTIPLE_ROWS` reader refusal is retired; the two honest single-structure escape hatches
  stay — `asedb_row_selection=index,row=<i>` pulls one row through as a standalone structure, and
  `--batch` still fans a multi-row `.db` out to N per-row conversions (the batch now detects the
  multi-row source by its frame count and re-triggers the M55 fan-out, preserving its semantics).
  Because a mixed-composition `assemble` output now re-parses as one variable-N object, the batch
  additionally validates the assembled whole against a stacked-contributions reference
  (`BatchReport.whole_object_validation`), proving the round-trip on top of the per-source reports;
  the dataset-level note records the variable-N property rather than apologizing for an
  unvalidatable whole.

### Removed

- **Retired the constant-N reader refusals (M73-S4).** With the constant-N invariant lifted (schema
  `2.0.0`, M72), a trajectory whose frames differ in atom count is now a first-class read, each frame
  carrying its own count (**P3** — a frame's N is the value it has). The three parser refusals are
  gone: `EXTXYZ_VARIABLE_ATOM_COUNT` (first raised v0.1), `LAMMPSDUMP_VARIABLE_ATOM_COUNT` (first
  raised v1.3), and `ASE_TRAJ_VARIABLE_ATOM_COUNT` (first raised v0.3). A variable-N deposition dump
  and a variable-N extXYZ trajectory now round-trip and validate per frame. **XDATCAR keeps its
  refusal** (`XDATCAR_VARIABLE_ATOM_COUNT`) — the format writes one element/count header shared by
  every configuration, so it genuinely cannot represent a varying atom count; the refusal now cites
  that format constraint, not the retired canonical-model invariant.

### Fixed — v1.8 + v2.0 architectural review

The post-release architectural review of the v1.8 and v2.0 work folded into this release (D64
in-version review discipline). No public surface changed; the fixes below correct honesty and
robustness gaps found by reading the shipped code.

- **The nightly benchmark now asserts the M73 variable-N read it claimed to cover.** The `ase_db`
  benchmark parsed a fixed-N system and never exercised a variable-atom-count read, so a regression
  in the variable-N path would not have shown up as a benchmark failure; it now reads a variable-N
  system and asserts the per-frame counts (closes #112).
- **Per-frame per-atom columns are carried losslessly, and reported honestly.** A constant-N
  trajectory whose parser attached per-frame per-atom columns kept them through the pipeline (they
  were previously dropped on the frame boundary), and the engine now reports and preserves per-atom
  keys across variable-N frames rather than silently narrowing to the first frame's key set (**P1**).
- **H5MD reads more, invents nothing, and reports mismatch.** `frame.time` is read; a per-particle
  mass/charge that disagrees between the `/particles` group and a frame is reported rather than
  silently preferring one; and the torn-tail recovery is extended so a truncated final step is a
  reported partial read, never a fabricated frame.
- **Analysis attributes only its own output.** A plugin's results are attributed to that plugin
  alone, and a plugin-name collision is guarded rather than allowing one plugin's namespace to
  absorb another's entries.

### Security — v1.8 + v2.0 architectural review

- **H5MD allocates nothing before bounding it.** Per-frame size and frame count are bounded, and an
  HDF5 external link is refused, *before* any allocation — a malformed or hostile file cannot drive
  an unbounded read (the M37 hardening posture extended to the new binary reader).
- **Continuous fuzzing (Scorecard `Fuzzing`).** Two Atheris harnesses — a parser harness and a
  discovery harness — run under ClusterFuzzLite (`.clusterfuzzlite/`, `cflite_pr.yml` per-PR advisory
  + `cflite_batch.yml` nightly), each asserting the parser/discovery contract (a valid result or a
  declared error, nothing else).
- **Static analysis, dependency updates, and signed releases (Scorecard `SAST` /
  `Dependency-Update-Tool` / `Signed-Releases`).** A real CodeQL run over both languages
  (`codeql.yml`) reaches the code-scanning dashboard; Dependabot (`.github/dependabot.yml`) proposes
  grouped, review-gated pin/dependency bumps across the GitHub Actions, pip, and npm ecosystems; and
  the published CI image is cosign-signed (keyless OIDC) with build-provenance attestation. A root
  `SECURITY.md` points at the full policy.

### Migration

- A real `1.0.0 → 2.0.0` migration carries stored 1.x objects forward: the single root-level
  `custom_per_atom` array is replicated onto every frame (mechanical, because 1.x guaranteed one N for
  all frames), recorded with one `operation="migrate"` provenance record. The migration registry chain
  is now `0.1.0 → 1.0.0 → 2.0.0`; older stored objects load through the full chain.

### Verified — corpus-scale (M75)

M75 adds **no behaviour**: it proves the schema-`2.0.0` / variable-N / H5MD work of M72–M74 correct
at corpus scale and **closes the refusal "evidence file"** the ladder kept open since v1.3 — every
"this trajectory is real and we cannot represent it, here is why" is now demonstrated as either
convertible or still-refused-with-a-reason, as committed test assets rather than deleted notes.

- **Report-completeness and absence-conformance properties now range over variable-N objects.** The
  `hypothesis` generator draws trajectories whose per-frame atom count varies (a shared base sliced to
  each frame's prefix, so atom identity stays index-consistent — Part 2 §3.2), and re-proves that a
  Conversion Report accounts for every field and that absence stays absence (**P1**/**P3**) under
  variable N.
- **The migration drill is widened to every emitted schema version, and the restore drill exercises
  the full chain.** A stored object authored at each of `0.1.0`, `1.0.0`, `2.0.0` migrates forward to
  current with exactly one recorded `migrate` transition (none when already current), and the whole
  golden corpus loads green through the chain — one named release gate. `scripts/restore-drill.sh`
  step 6 now reads its expected endpoint from `xtalate.schema.SCHEMA_VERSION` and demonstrates a real
  `0.1.0 → 2.0.0` canonical migration on a restored instance, so the drill never goes stale at a
  future major.
- **A variable-N two-hop matrix drives the grand-canonical H5MD golden into every write target**
  (nightly), and a `migrate_10k` benchmark confirms a `1.0.0 → 2.0.0` migration of a 10⁴-frame object
  stays corpus-scale-viable (measured, not gated).

**Refusal retirement.** Every reader refusal M73 retired, the release that first recorded it, and
where its now-reads-through is demonstrated:

| Refusal code | First recorded | Now demonstrated by |
|---|---|---|
| `EXTXYZ_VARIABLE_ATOM_COUNT` | v0.1 | evidence-closure: a 1→2-atom extXYZ trajectory |
| `ASE_TRAJ_VARIABLE_ATOM_COUNT` | v0.3 | M73 `tests/parsers/test_ase_traj.py` (variable-N `.traj`) |
| `LAMMPSDUMP_VARIABLE_ATOM_COUNT` | v1.3 | evidence-closure: the deposition wild dump |
| `ASEDB_MULTIPLE_ROWS` | v0.3 | evidence-closure: a multi-row ASE `.db` read whole |

**Evidence closure.** The refusal "evidence file" outcomes, each a committed asset in
`tests/test_evidence_closure.py`:

| Trajectory class | Source asset | Outcome |
|---|---|---|
| grand-canonical (2→3→4 atoms) | H5MD `gcmc-variable-n-3frame` golden | convertible → extXYZ, validates per frame |
| deposition (3→4→4 atoms) | LAMMPS `dump-variable-n-deposition` wild dump | convertible → extXYZ, validates per frame |
| variable-N extXYZ (1→2 atoms) | inline, mirrors `tests/parsers/test_extxyz.py` | convertible → extXYZ, validates per frame |
| multi-row ASE `.db` (H2 then He) | built as `tests/parsers/test_ase_db.py` does | convertible → extXYZ, validates per frame |
| any constant-N target (POSCAR/CONTCAR/XDATCAR/CIF) | any variable-N source | still refused at pre-flight, offering `frame_selection` — **never** padded, masked, or truncated to one N |

A structural companion (`test_no_code_path_pads_masks_or_truncates_n`) asserts the *absence* of any
ghost-atom code path in `src/xtalate/` by construction, so the no-ghost-atoms rule (M73) stays a
citable guarantee and not just a behavioural one.

## [1.8.0] — 2026-09-13

Schema version: 1.0.0

v1.8 is the **Analysis Plugin Surface**: a stable, third-party-facing way to *read* a Canonical
Object and annotate its own namespace — element counts, a density, an RDF — **without touching the
core, and without ever changing what Xtalate converts, reports, or validates** (P6). Analysis is
annotation, not conversion: results land in `user_metadata.custom_global` (the container the core
carries but never interprets), are contained to the plugin's own `"<name>:"` namespace *structurally*
rather than on trust, and are recorded in Provenance as an `operation="analyze"` record. It adds
**zero schema fields** — the schema stays `1.0.0`, because `operation="analyze"` was reserved
vocabulary in the 1.x schema all along, and a `str` field gaining a documented value changes no
shape. First-party analysis stops at **one trivial reference plugin** by design; RDF, coordination
numbers, trajectory statistics, and anything ML are yours to build as plugins — the core never
depends on, bundles, or blesses any of them.

### Added — the `AnalysisPlugin` SDK, structural containment, and discovery (v1.8 M68; D267–D269)

A third plugin kind on the frozen public SDK: `xtalate.sdk.AnalysisPlugin` — a `name`, a `version`,
and one `analyze(canonical) -> Mapping[str, JsonValue]` method, no lifecycle hooks or configuration
language (D267). The runner (`xtalate.sdk.run_analysis`) makes two guarantees literal:
**containment is enforced, not trusted** (D268) — the plugin is handed a **deep copy** so it can
mutate nothing that matters, and only keys prefixed `"<name>:"` are merged; any escape (an
un-namespaced key, a scientific path, another plugin's namespace), any value `user_metadata` cannot
hold, or any exception is an `AnalysisError` with the caller's object returned **untouched**; and
**every run is recorded** (D269) — one `ConversionRecord(operation="analyze")` naming the plugin,
its version, and the keys it wrote. Discovery gains a third entry-point group, `xtalate.analysis`,
resolved by `default_registry()` exactly like parsers and exporters.

### Added — the composition reference plugin (v1.8 M69; D270)

`xtalate-analysis-composition`, its own installable distribution and a hard CI canary: element
counts, a reduced Hill formula, and mass density — deliberately trivial science, deliberately
exemplary honesty. Mass density is reported **only** when the source carries both a cell and masses;
otherwise it is `null` with a `density_note` stating *why*, and the plugin **never** fabricates
masses (filling absent data is recovery's job, and recovery is explicit — P3/P4, D270). An
import-linter contract proves it builds only against the frozen `xtalate.sdk` and `xtalate.schema`.

### Added — the plugin inventory, the analyze surface, and the Analysis tab (v1.8 M70; D271–D272)

You write a plugin once; three surfaces read the keys it wrote, all through the **same** engine, so
they can never drift. `GET /v1/plugins` advertises the installed plugins of **all** kinds through one
inventory rather than three per-kind routes (D271); `POST /v1/analyze` runs one plugin as a job and
embeds its result in the completed job's `analysis_report`; the CLI's `xtalate analyze FILE --plugin
<name>` prints the namespaced keys as a labelled table (or `--json`); and the Web UI's **Analysis
tab** offers the installed plugins and renders results **generically** — walking the map by JSON
value type with zero branching on any key or plugin name, so a third-party plugin renders through
exactly the same path as the reference one. A plugin that breaks containment is a **reported**
failure — a completed job with `analysis_report.status: "error"` naming the plugin — not a 500
(D272).

### Added — the third-party proof and the release (v1.8 M71)

The version's stopping bar, run literally: `tests/fixtures/xtalate_toyanalysis`, a toy third-party
analysis plugin as its own installable distribution, **written from the developer guide's "Writing
an analysis plugin" chapter alone** — against only the frozen public SDK, with zero core edits — and
installed as a second analysis CI canary beside the reference plugin. Its suite proves the whole
contract end to end on a *real installed distribution*: discovered additively in the registry, run
and contained by `run_analysis`, absence-honest about a cell-less source's volume (P3/P4), and
rendered on the CLI consumer surface. The package reaches **1.8.0** on schema **1.0.0**; the git tag
and publish are the maintainer's manual, nightly-green-gated step.

### Changed — the `main` compose CI rides out transient registry rate limits (D273)

The `main.yml` compose-integration and e2e jobs split the single `docker compose up -d --build
--wait` into a bounded backoff-retry `docker compose pull --ignore-buildable && docker compose build`
followed by `docker compose up -d --wait` from the now-local images. On both the M69 and M70 merges
the compose job aborted with `toomanyrequests: Rate exceeded` while a sibling job pulling the
identical images from a different runner IP passed — proof the throttle is a *transient, per-IP
anonymous registry rate limit* every public registry enforces, not a config fault a registry-hop
cures (D273).

## [1.7.0] — 2026-09-06

Schema version: 1.0.0

v1.7 is **File Repair**: *explicit, chosen, recorded modification* — never silent fixing. A
Canonical Object can now be modified on request, between parse and pre-flight, through a
**closed set of four** operations (`wrap_into_cell`, `center`, `deduplicate`, `species_reorder`),
each applied in the order asked, each recorded as an Assumption with its complete parameters, so a
repaired conversion is reproducible from its report alone. The milestone is **API-additive + CLI +
UI**: it adds **zero schema fields** — the schema stays `1.0.0`, because `operation="repair"` was
reserved vocabulary in the 1.x schema all along, and activating a documented reserved value changes
no shape — and repair is never automatic: nothing is modified unless the user asks, and no report
ever says "fixed". The closed set is the "not a molecular editor" boundary: byte-level repair stays
with parse-time recovery, and a file that cannot become a Canonical Object cannot be repaired, only
recovered.

### Added — the repair engine (v1.7 M64; D249–D251)

The `RepairOperation` contract (`src/xtalate/repair/`): a pure, deterministic,
Canonical Object → Canonical Object transform applied by the Conversion Engine **between parse and
pre-flight**, recorded with the D249 triple — an Assumption carrying the operation and its complete
parameters, a plain-language statement of what changed, and a `ConversionRecord(operation="repair")`
in Provenance. Repairs are all-or-nothing (one blocked operation refuses the whole set with nothing
applied) and ride the **ordinary Conversion Report** — one pipeline, one report schema. The hazard
taxonomy gains the **transformative** fourth class (Part 4 §3.1): a repair that changes values in
place and loses the originals carries the same consent discipline as reductive loss — explicit
request **plus** a `ReportWarning(source="repair")` naming exactly what is unrecoverable. The
flagship operation lands first: **wrap-into-cell** (`wrap_into_cell`), the minimum-image fold into
the simulation cell with deterministic boundary handling, carrying the R5 warning
(`WRAP_DISCARDS_UNWRAPPED_PATHS`) that wrapping discards unwrapped diffusion paths; a cell-less
object **refuses** through the existing `missing_lattice` recovery — wrap invents no box.

### Added — center, deduplicate, species reorder — the set closes at four (v1.7 M65; D252–D254)

The remaining three operations complete the closed set on the same engine, over the shared
**per-atom reindex spine** (`repair._reindex`): **species reorder** (`species_reorder`) regroups
atoms by element in first-appearance order via one frame-invariant permutation applied to every
frame (non-destructive — the recorded map recovers the original order exactly, and the
`ATOM_ORDER_CHANGED` advisory is suppressed when nothing changed); **center** (`center`) translates
a stated reference (`centroid` or `cell_center`) to a stated target (`origin`, `cell_center`, or an
explicit `[x, y, z]` Å coordinate) — both required, no default (P4) — positions only, with the
`CENTER_DISCARDS_ABSOLUTE_POSITION` transformative warning; **deduplicate** (`deduplicate`) removes
atoms closer than a user-supplied `distance_threshold` (no default), single-structure only, with
the lowest original index surviving each cluster, survivor values kept verbatim (never an averaged
pseudo-atom), minimum-image only along the axes the cell declares periodic (a cell's presence is
not periodicity, P3), and the Assumption enumerating the removed atoms exactly by {index, species}.
The composition proof: an ordered stack (wrap → dedupe → reorder) converts, validates, and
re-derives byte-identically from the report's ordered Assumption chain alone.

### Added — the CLI, API, and UI surfaces (v1.7 M66; D255–D257)

The same closed set is reachable from every surface: the CLI's repeatable `--repair
OPERATION[,param=value…]` flag (an ordered list applied in argument order — order is scientific
meaning — carried inside the ordinary ConversionReport under `--json`); the additive `repairs`
field on `POST /v1/convert`'s options (an ordered list of `{operation, parameters}`, parameters
required up front — a malformed repair is a clean `MALFORMED_REQUEST`, and the only interactive
pause a repair can cause is the genuine cell-less `missing_lattice` block); and the Web UI's
**repair card** in the pre-conversion step (add, parameterize, remove, order — the list *is* the
applied order), with repair rows marked **⟳ "Modified on request"** — a blue mark deliberately
distinct from the ◆ violet assumption mark, because a transformed coordinate is not a fabricated
one — and the Compare tab rendering the wrapped before/after from canonical geometry. The `⟳` mark
is the one new vocabulary artifact of the whole milestone; the schema stays `1.0.0`.

### Added — the property suite and the release (v1.7 M67; D258–D259)

The version's contract — *every repair is reproducible from its report alone* — is proven at
property scale (`tests/property/test_repair_properties.py`): wrap idempotence, dedupe
removal-exactness, species-reorder permutation validity, and report reconstruction (a fresh
conversion re-derived from the recorded Assumption parameters alone yields byte-identical output),
under the registered `pr`/`nightly` hypothesis profiles. The package reaches **1.7.0** on schema
**1.0.0**; the git tag and publish are the maintainer's manual, nightly-green-gated step.

### Changed — a resumed blocked repair resolves in place (D260)

The repair stage runs between parse and pre-flight (D250), and a repair that blocks resolves
through a pre-supplied recovery choice instead of refusing unconditionally: the engine applies the
block scenario's choice to the object first (recording it as a recovery Assumption with the
caller's origin — `preset` or `user`), then retries the repair against the recovered object. A
cell-less `wrap_into_cell` (or a `cell_center` center) still pauses for the existing
`missing_lattice` recovery when no choice is supplied, but the resume — and the CLI's
`--recover missing_lattice=…` preset — now finishes the job instead of re-pausing with the same
block. All-or-nothing is preserved — a repair that still blocks after a supplied recovery (e.g. a
`manual_input` lattice that is itself singular) refuses with the pre-repair Assumptions carried —
and the recovery is recorded ahead of the repair row it enabled (the report's row order stays the
application order). Nothing is ever fabricated beyond what the caller's own recovery choice
fabricates, and a field the target cannot store (a wrap on plain XYZ) is audited in `supplied`
without entering the write plan (D47).

### Changed — wrap fold clamped to `[0, 1)` and the R5 warning made conditional (D258)

`wrap_into_cell`'s fold is `np.mod(frac, 1.0)` with a `1.0 → 0.0` clamp (`_fold_fractional`), so
a coordinate within float-underflow of a cell face (below the ULP of 1.0, ~1.1e-16) still lands
inside the half-open interval — the fold is deterministic and idempotent at every precision (the
M67-S1 property asserts the full domain). The R5 `WRAP_DISCARDS_UNWRAPPED_PATHS` warning fires
only when the application actually moved positions (within the 1e-9 Å position tolerance); an
already-in-cell structure carries no warning, matching deduplicate and species reorder's no-op
discipline.

### Fixed — the v1.6/v1.7 architectural review (D261–D266)

The combined v1.6 ("Visualization — Mol\*") + v1.7 ("File Repair") architectural review folds in
here per D64. The architecture held — the read-only viewer as an additional presentation of the
reports, the repair engine's explicit-consent discipline, and the P3 absence rules all verified —
but the review found and fixed:

- **Wrap folded non-periodic axes (Critical).** `wrap_into_cell` folded all three fractional axes
  regardless of `pbc`, silently moving atoms across a boundary the cell does not declare periodic —
  a corrupting transform of scientific coordinates. Wrap now folds only the axes the cell declares
  periodic and leaves the rest, mirroring deduplicate (a cell's presence is not periodicity, P3),
  proven by the wrap-flagship e2e journey on a genuine out-of-cell fixture (D261).
- **A no-op repair claimed a loss.** A `wrap_into_cell` or `center` that moved nothing still emitted
  its transformative warning and hazard; both are now suppressed when the application changed no
  position (within the 1e-9 Å tolerance), matching the deduplicate/species-reorder no-op discipline
  so the report never states a loss that did not happen (D262).
- **The recovery preview was repair-blind.** The pre-flight and recovery-preview seams
  (`preflight`/`preview_recovery`) now thread the requested repairs best-effort, so the preview
  describes the repaired document the conversion will actually write rather than the raw parse (D263).
- **Geometry endpoints under load.** The frame window is capped mid-stream — an over-cap request is
  `422 FRAME_LIMIT_EXCEEDED`, never a silent clamp — swept bytes answer `410` at every call site, the
  server-side geometry cache is guarded by a lock against concurrent readers, and the heap
  byte-estimate uses an honest ×4 factor (D264).
- **Mol\* viewer state loss and legacy routing.** The viewer keeps one stable canvas node across
  expand/fullscreen and reconciles the theme in place on a live light/dark flip (never a re-mount
  that would drop camera state), and a legacy bookmark now follows the keyset history cursor (capped
  at 50 pages) instead of assuming a fixed page (D265).
- **Security dependency bumps.** `next` → 15.5.25 (RCE advisory), and `sharp` 0.35.4 / `qs` 6.16.0 /
  `js-yaml` 4.3.2 via `npm audit fix` (no `--force`); the two remaining moderate advisories are the
  dev-only vitest toolchain and are documented as deferred (D266).

## [1.6.0] — 2026-08-30

Schema version: 1.0.0

v1.6 is **API-additive + frontend**: the read-only geometry endpoints of M59 and the Mol\* Structure /
trajectory / Compare viewer of M60–M63. It changes **no library/CLI surface** — `xtalate capabilities`
lists exactly what v1.5 listed — and adds **zero schema fields** (the schema stays `1.0.0`). The viewer
is a read-only presentation of the Canonical Object and the reports; measurement, selection, and
rendering export are deliberate omissions (a viewer, never an editor). The git tag and publish are the
maintainer's manual, nightly-green-gated step.

### Added — read-only canonical-geometry endpoints (v1.6 M59; D232)

Two additive `GET` routes under `/v1` expose an uploaded file's — or a conversion's source/output —
canonical geometry as JSON, for read-only consumers (the structure viewer among them):
`GET /v1/files/{file_id}/geometry` and `GET /v1/conversions/{conversion_id}/geometry?side=source|output`.
Both take a half-open, 0-based `?frames=start:end` window (default `0:1`, a single structure) and
return `species`, an optional per-frame `cell`, and per-frame `positions` as nested lists. The
endpoints ride the existing streaming engine — never materializing a whole trajectory — behind a
byte-bounded server-side cache, so server memory stays bounded by the window plus the cache budget.
Two honesty rules are pinned: **absence renders as absence** — a cell-less source answers `cell:
null`, never a fabricated box, and the projection carries no bonds; and **geometry expires with the
bytes** — `410 FILE_EXPIRED` / `OUTPUT_EXPIRED` once the underlying bytes are gone, while the
conversion record and its reports remain readable. A malformed or reversed range is
`400 INVALID_FRAME_RANGE`.

### Added — the Structure tab (v1.6 M60; D235)

The **Structure** tab on `/files/[file_id]` and `/conversions/[conversion_id]` renders the structure
*the report describes*: the M59 Mol\* viewer fed from the geometry endpoints, with a species legend
(color paired with the element label as text), the unit-cell wireframe drawn **only when a cell is
present** (a cell-less file renders boxless with the explicit no-simulation-cell caption — P3), and
the ◆ supplied-violet rule — a lattice fabricated by recovery renders violet with its Assumption one
click away (the flagship: `relax.traj → POSCAR`'s bounding box). Honest loading / expired / refused
states throughout: expired bytes read the expired copy with the reports intact; a refused conversion
mounts no viewer.

### Added — trajectory animation (v1.6 M61; D236–D238)

Multi-frame objects gain a **frame scrubber + playback** on the Structure tab: a client-side sliding
window over the ranged geometry endpoint keeps decoded frames memory-bounded (never the whole
trajectory — browser memory stays flat under sustained playback), the readout is a **frame number**
(`frame N / M`) with **no invented time axis** (the wire carries no timestep), and each displayed
frame draws **that frame's** unit cell (a variable-cell NpT trajectory breathes; a cell-less frame
draws no box). Frame indices are the report's own indices, and a `frame_selection` conversion names
its source frame from the report's Assumption — one click away. Large trajectories degrade honestly:
the scrubber states that windows re-stream from the server, never a hidden stall.

### Added — the Compare tab (v1.6 M62; D239–D240)

The **Compare** tab on `/conversions/[conversion_id]` renders the two objects the Validation Engine
diffed — source and re-parsed output — side by side in two synchronized viewers (camera-locked
always, frame-locked only where the frame counts match, with the exported-frame marker on the source
track). Every annotation is report-sourced, never a client computation: the RMSD overlay reads the
Validation Report's own `positions_rmsd` measured value (the sole quantitative number on the tab,
check row one click away), dropped-field reasons render the Conversion Report's `removed` entries
verbatim on the source side, and the supplied-violet correlation marks a fabricated lattice on the
output side only. A one-side-expired Compare names the expired side and renders no viewer; a refused
conversion's page is its refusal.

### Added — accessibility posture, e2e/perf hardening, the release (v1.6 M63; D241)

The viewer is a `<canvas>` and is not the accessible record — and does not need to be, because every
fact it presents exists as text in a report: **the reports are the accessible record; the viewer is
an additional presentation**. What meets the WCAG AA bar is the viewer chrome — legend, captions,
scrubber, badges, Compare overlays — contrast-guarded in both themes and keyboard-traversable (tab
switch + arrow scrub + reachable controls), swept by axe over the live Structure and Compare tabs.
The impl-plan §5 browser suite is closed as asserted e2e journeys (cell-less boxless caption, an NpT
cell animating, a timestep-less XDATCAR scrubbing by frame number with no time axis, geometry 410s
with the reports intact, the Compare flagship, bonds off by default with the persistent heuristic
badge and no report mentioning them), and the M59/M61 spike numbers were re-measured on the finished
tabs and recorded as release artifacts — no regression (browser playback holds flat at 55→57 MiB;
high-atom scrub re-streams at ~2.6 s/window).

## [1.5.0] — 2026-08-27

Schema version: 1.0.0

### Added — the batch surface (v1.5 M54; D201–D204)

A batch form for the library and CLI: `xtalate convert --batch manifest.yaml` resolves an
ordered YAML manifest (literal paths and/or deterministic globs, one target, shared settings +
optional per-file overrides, the `--recover` preset grammar), fans each file out to the ordinary
single-file conversion path, and returns a `BatchReport` that embeds every per-file
`ConversionReport`/`ValidationReport` **verbatim** (the same file converted alone and inside a
batch serializes byte-identically) with dataset-level tallies that are counts, never
restatements. Failure isolation is structural: a per-file parse failure or refusal is that
file's outcome and the batch always completes (`--fail-fast` stops at the first non-converted
file). Two output modes: `per-file` (one file per source into a directory) and `assemble` (N
sources → one multi-frame extXYZ, per-contribution validation, and the honest dataset-level
variable-N note reusing the existing `EXTXYZ_VARIABLE_ATOM_COUNT` refusal, recorded into the
v2.0 variable-N evidence stream). The batch exit code is the worst per-file outcome under the
0–5 ladder; a malformed manifest — or one carrying a selection/split/dedup key, which the batch
surface deliberately does not implement (aggregation, not curation, roadmap §11) — is a usage
error (exit 1). The manifest carries the shared conversion settings in batch mode; the
conflicting CLI flags are refused rather than silently ignored. Schema stays **1.0.0**.

### Added — the ASE `.db` format, read and write (v1.5 M55; D205–D208)

`ase_db` joins the format set as a full read **and** write format — the third ASE-backed one (after
extended XYZ and the ASE `.traj`). On read, the parser launders every default ASE manufactures for a database row back
to absence (an all-zero cell, Z-derived masses, zeroed momenta, empty constraints, and ASE's
generated `unique_id`/timestamps/`user` all become `None`/dropped, never invented data), and carries
each row's key-value pairs and `data` blob verbatim into `user_metadata.custom_global` under an
`ase_db:<key>` namespace. On write, one Canonical Object becomes one `.db` row — charges/moments,
energy/forces on a calculator, dual-source stress written Voigt-6 under a declared sign convention,
and the key-value/`data` carry restored. A **dataset is aggregation, not a new model**: a single-row
`.db` is one structure, and a **multi-row** `.db` is not folded into a trajectory — on the single-file
path it refuses with the recoverable `ASEDB_MULTIPLE_ROWS` (resolved only by the new
`asedb_row_selection` scenario — a `frame_selection` sibling: `index` re-parses one chosen row, `all`
is the batch fan-out), and under `xtalate convert --batch` it **fans out** into N ordinary per-row
conversions in one `BatchReport` (each an explicit, recorded `asedb_row_selection=index` choice keyed
`<path>::row=<i>`, each embedded report byte-identical to converting that row alone). The batch
`assemble` output mode generalized from M54's extXYZ-only byte-concatenation to an **exporter-mediated
combine** behind a declared `FormatCapabilities.assemble_capable` capability: `.db` is the second
assemble-capable target (N single-structure sources → one N-row `.db` dataset), and `extxyz ↔ ase_db`
dataset translation is symmetric (assemble to `.db`, fan out from `.db`). extXYZ assemble stays
byte-identical to M54. Schema stays **1.0.0**.

### Added — the DeePMD-kit NumPy system format, read and write, and the first directory I/O seam (v1.5 M56; D209–D214)

`deepmd_npy` joins the format set as a full read **and** write format — DeePMD-kit's MLIP training
layout, and the first format whose native form is a **directory** rather than a file. M56 lands the
directory I/O seam it rides: a new `FormatCapabilities.directory_format` flag, additive
`parse_dir` / `sniff_dir` / `export_dir` / `assemble_dir` hooks carrying an ordered relative-path →
bytes mapping, a generic directory-listing entry in the sniffer (no per-format logic in discovery),
and a directory-output result surface on the engine/CLI (`convert … --to deepmd_npy -o DIR`). On
read, one DeePMD system becomes one Canonical Object: `type_map.raw` → species (a missing map is the
recoverable `DEEPMD_MISSING_TYPE_MAP`, resolved by the existing `missing_species` scenario), absent
labels stay `None` (never zero-filled), shape mismatches refuse `DEEPMD_INCONSISTENT_SHAPES`, a
pickled/object `.npy` refuses `DEEPMD_MALFORMED_LAYOUT` under `allow_pickle=False` (never
unpickled), and DeePMD's `set.000`/`set.001`/… train/test sharding is **concatenated in sorted order
with the dropped partition reported** (`DEEPMD_SET_PARTITION_DROPPED`) — aggregation, never curation
(the write side emits one `set.000`, never a split). The virial is a **recorded deterministic
mapping** (`virial ↔ stress` via stress·volume under DeePMD's documented sign convention, D211),
pinned by a hand-computed golden fixture; a source system's type numbering carries verbatim under a
`deepmd_npy:*` namespace and is restored byte-faithfully on write. Under `--batch`, `assemble` to
`deepmd_npy` groups contributions **by composition** into N systems (`system_000/`, `system_001/`, …)
— a DeePMD system is fixed-composition — with the grouping declared in the aggregate note (D214);
`deepmd_npy` enrols in the nightly round-trip matrix as source and target. Schema stays **1.0.0**.

### Added — the pymatgen in-memory adapters (v1.5 M57; D215–D216)

Two library functions, `xtalate.adapters.from_pymatgen(canonical)` and
`xtalate.adapters.to_pymatgen(canonical)`, for composing Xtalate with pymatgen **in one
process** — a library seam, **not** a registered format: there is no file, so no sniffer
entry, no capability-matrix row, no CLI subcommand, and nothing in the round-trip matrix.
pymatgen is consumed lazily at that seam behind a new optional extra (`pip install
xtalate[pymatgen]`) and is never a dependency — `import xtalate` stays pymatgen-free.
`from_pymatgen` reads a periodic `Structure` (fractional-native, lattice → `cell`) or a
non-periodic `Molecule` (`cell = None`, never a fabricated identity lattice);
`to_pymatgen` dispatches on `cell` presence back to the matching type, refuses a
multi-frame trajectory honestly, and restores carried values (oxidation states,
site properties, a genuinely-set total charge or non-default spin multiplicity).
Exactly as with the ASE wraps, pymatgen's manufactured construction defaults are
laundered to absence (the fabricated total charge of an unconfigured `Structure`, a
default spin multiplicity), and — since there is no ConversionReport to state losses
into — every unmapped payload carries verbatim under `pymatgen:<key>` instead of being
dropped.

### Added — the `batch_convert` API job kind, its Web UI record, and the flagship example (v1.5 M58; D217–D219)

`POST /v1/batch/convert` submits an ordered list of `file_id`s with one target and shared
options (per-file overrides replace the shared value; `recovery_choices` replace, never merge)
and fans out to **ordinary child convert jobs** — each a navigable job record with its own
pause, refusal, and expiry, exactly as if submitted alone. The parent completes only when every
child is terminal; its result is the **aggregate** — the reused library
`BatchTallies`/`LabelPresence` and one entry per child embedding that child's
`ConversionReport`/`ValidationReport` **verbatim** (a dataset is a container of ordinary
reports, never a new model — the Part 6 preamble; the API reproduces the library `run_batch`
contract but does not run it). Per-file consent stays per-file: a child that pauses leaves the
parent honestly non-terminal at `awaiting_recovery` with **no batch-level recovery prompt**, and
the parent re-drives itself lazily on its own poll once every child is settled (covers
resume-completed and expiry-resolved children with one mechanism). The job envelope gains an
additive `children` projection, so the batch record is navigable in every state. The Web UI
renders the parent on the existing job-record page — tallies plus links into each child's
ordinary conversion record, honest non-terminal state included (**navigable, not novel**; a
dedicated batch page stays cut to v1.5.1). The roadmap's stopping point ships as a runnable
example — `examples/batch_assemble_training_set.py` — converting a mixed VASP/QE/LAMMPS
manifest of committed real fixtures into one assembled extXYZ training set with the
dataset-level variable-N note stated aloud, plus two measured benchmarks
(`batch_convert_100_files`, `parse_asedb_1k_rows`). New error codes `EMPTY_BATCH` (422) and
`JOB_CANCELLED` (job-body) join the D104 registry. Schema stays **1.0.0**.

### Fixed — the v1.4/v1.5 architectural review (D220–D229)

The combined v1.4 + v1.5 architectural review (`v1.4.0` was already tagged, so its fixes fold here
alongside v1.5's own, per D64). The architecture held — the Ry→eV unit tables and stress sign
conventions, the P3 absence discipline, the verbatim-embedding "a dataset is aggregation, not a new
model" invariant, worst-status exit codes, and failure isolation all verified — but the review found
and fixed:

- **QE output, a torn run silently accepted as complete (Critical).** `qe_pw_out` never consulted
  QE's `JOB DONE.` completion sentinel, so a run cut at a clean line boundary emitted a final frame
  pairing that step's real energy with the *initial* geometry — a poisoned training pair. The parser
  now refuses an unterminated tail with `QEOUT_TRUNCATED` (recoverable via `truncate_corrupt_tail`),
  and a `crystal`-unit position in a variable-cell step now converts against the step's own updated
  cell, not the initial one (D220).
- **QE output robustness:** a non-numeric species-mass column refuses `QEOUT_UNRECOGNIZED_LAYOUT`
  instead of crashing; the stress anchor tolerates whitespace drift so a present block is never
  dropped; ionic-relaxation non-convergence is flagged, not only SCF (D221).
- **QE input transparency:** `&system` lattice parameters a chosen `ibrav` does not use are now
  carried and warned rather than silently dropped, and `ecutwfc`/`ecutrho` are bucketed under
  `&system` (their real QE namelist), so the "nothing is dropped (P1)" claim holds (D222).
- **ASE `.db`/`.traj`:** a length-9 flattened calculator stress no longer crashes `export_warnings`,
  and a non-`FixAtoms` constraint the report claimed to carry is now actually carried (P1) — both
  fixed in the `.db` and mirrored `.traj` paths (D223); the `ase_db:data` kv/blob namespace collision,
  the full-row materialization on the multi-row refusal path, and a value-blind writability
  prediction were also resolved (D224).
- **pymatgen adapters:** partial site occupancy now round-trips through `to_pymatgen`/`from_pymatgen`
  instead of being silently promoted to 1.0, and a disordered input refuses cleanly instead of raising
  `AttributeError` (D225).
- **DeePMD:** a per-set atom-count mismatch refuses `DEEPMD_INCONSISTENT_SHAPES` and a degenerate
  (zero-volume) cell with stress refuses via `unrepresentable()`, both instead of a raw `ValueError`
  (D226).
- **Batch core:** the assemble source→`system_NNN` assignment is now recorded (auditable, not merely
  recomputable), per-file mode releases each file's output bytes and canonical object after writing
  (memory tracks reports, not payloads), and a multi-row container is no longer parsed three times
  (D227).
- **Batch API (security + lifecycle):** the `file_ids` manifest is hard-capped (`422 BATCH_TOO_LARGE`)
  and counted against the concurrency limit at submit, so a fan-out can no longer bypass
  `max_concurrent_jobs`; a cancel now stops in-flight children; a child crashed mid-run expires and
  fails the parent rather than hanging it forever; and the batch-parent re-drive no longer races into
  a double-enqueue (D228).
- **Docs:** `docs/cli.md` documents `--batch`, `docs/ARCHITECTURE.md` §9 catches up to the QE and v1.5
  formats, and the residual OpenSSF Scorecard findings are documented as accepted solo-maintainer
  exceptions (D229).

## [1.4.0] — 2026-08-23

Schema version: 1.0.0

### Added — QE real-world hardening as a hybrid corpus (v1.4 M53-S1; D198)

The real-world test corpus (`tests/wild/`) admits the QE pw.x pair under the corpus-governance
rules, with two existing oracles wired in: **`qe_pw_in` joins the round-trip self-consistency
oracle** (a full read+write format — parse, re-export through its own exporter, re-parse, assert
scientifically equal, the LAMMPS pattern; `qe_pw_out` is parser-only, so it is never a round-trip
case), and a **`qe_pw_in`↔`qe_pw_out` pair asserts the input-echo agreement** — the M50 input
parser and the M52 output parser are the two readers of one run and must land the same cell /
species / positions (the `_qe_run` cross-check assertion, reused). An **authored-realistic batch**
spans QE 6.x and 7.x layouts across SCF / ionic `relax` / `vc-relax` (per-step cells) / MD runs,
an **unconverged** SCF (energy read present-with-value and flagged `QEOUT_UNCONVERGED`), a
**killed run** (refuses `QEOUT_TRUNCATED`; a companion case recovers under
`truncate_corrupt_tail=truncate`), **decorated species labels** (`Fe1` → Fe, `O_vac` → O) plus the
unresolvable-label refusal, two **nonzero-`ibrav`** inputs (2 fcc, 4 hexagonal), and a
carried-payload input proving the pseudopotential + `K_POINTS` carry survives the round-trip —
every file parses clean-or-flagged with zero silent anomalies, each anomaly named in its manifest.
Batch 1 is self-authored (Apache-2.0, each fixture generalizing a committed M50–M52 golden's
known-good bytes); **real community-contributed QE pw.x files are welcome** into the same harness
(developer guide §5.7). The release is honest about provenance: batch 1 is **authored-realistic**
broadness across QE 6.x/7.x with a standing call for real-world contributions, not "validated
against real wild files."

### Added — the CP2K gate resolves to the community-plugin handoff, and the QE pair is documented (v1.4 M53-S2; D199)

The CP2K question is settled honestly: the effort condition (≈ 5.6 cumulative weekends through
M52, over the ≤ 5.5 in-tree threshold) and the budget reality resolve the gate to the
**pre-authorized community-plugin handoff** — shipped as a deliverable, the first test of the
post-1.0 contributor model, not a silent omission. The README carries a "CP2K plugin wanted" call
pointing at the frozen SDK seam (`xtalate.parsers` / `xtalate.exporters` entry points + the stable
base classes — no core change needed out-of-tree), the reference plugin as template, the v1.2–v1.4
parser families as three worked examples (structured input / log output / input-output pairing),
and a named maintainer-review commitment. In-tree CP2K, if ever wanted, is a new milestone. The
same slice documents the QE pair to the world: the README scope statement grows to the seven
Phase-1 formats plus the read-only VASP-output formats plus the full read+write LAMMPS pair plus
the **QE pw.x pair** — `qe_pw_in` full read+write (the extXYZ → QE relabeling-setup arrow with the
honest-incompleteness warning) and `qe_pw_out` read-only output (the MLIP flagship reads a pw.x
run into a label-complete extXYZ training file) — closing the DFT-relabel loop with the VASP
formats, and the add-a-format guide gains the "structured input + log output" pairing worked
variant (developer guide §5.1.3).

### Added — the QE pw.x input parser (v1.4 M50; D188–D191)

Quantum ESPRESSO enters the format family: the **pw.x input** reader (`qe_pw_in`, schema line
`1.0.0` — the `1.4.0` package bump is M53's) parses the namelist + card grammar end to end over a
shared `_qe` mapping core the M52 pw.x output parser will reuse. Per-card units are converted
deterministically at the boundary (never a scenario — QE declares its units in the file), the
`ibrav` Bravais encodings expand to explicit lattices hand-pinned per supported value
(`1, 2, 3, 4, 6, 8, 12, −12, 14`; an unsupported value refuses, never a guessed lattice), species
labels resolve through QE's documented label rule (`Fe1` → Fe, `O_vac` → O, each resolution
recorded), declared masses promote to `atoms.masses`, and pseudopotential filenames ride
`user_metadata.custom_global["qe:pseudopotentials"]`. An unresolvable label refuses
`QEIN_UNRESOLVED_SPECIES_LABEL`, completable through the existing `missing_species` recovery
(`species_map`/`upload_reference`) — no QE-specific scenario invented. Recognized simulation context
routes to `simulation.extra`; `K_POINTS` and every other unconsumed entry/card are carried verbatim
with the `QEIN_UNMAPPED_ENTRY_CARRIED` warning (kept + reported, never refused). Registered
**parser-only as a staging state** — the exporter is M51's deliverable.

### Added — the QE pw.x input exporter (v1.4 M51; D192–D194)

The QE input pair closes: `qe_pw_in` is now a full **read+write** format (the M50 staging state
closes; `xtalate capabilities` shows both directions). The exporter writes explicit
`CELL_PARAMETERS {angstrom}` with **`ibrav = 0` always** (never a reverse-derived `ibrav` code),
`ATOMIC_POSITIONS`/`ATOMIC_SPECIES`, and the three required namelist shells, carrying back a
QE-originated object's pseudopotentials, `K_POINTS` card, namelist entries, and recognized
simulation context **only when present** (never fabricated onto a non-QE object). It carries the
version's honest-incompleteness policy: a *runnable* pw.x input needs physics the object
legitimately lacks, so the exporter invents none of it — no defaulted cutoff, no defaulted mesh —
and raises the **`QEIN_INCOMPLETE_INPUT`** warning naming every entry the user must supply before
pw.x will run; an absent pseudopotential writes an unmistakable placeholder token, never a
plausible filename. Absent masses resolve through the existing `missing_masses` recovery
(IUPAC standard weights); lattice and trajectory gaps through `missing_lattice`/
`frame_selection`. The identity round-trip (`input → canonical → input`) is proven for a complete
QE input — no incompleteness warning — and `qe_pw_in` joins the nightly round-trip matrix as a
source and target, with a relabeling flagship (`examples/convert_extxyz_to_qe_pw_in.py`) showing
the reported incompleteness. Schema line stays `1.0.0`; the `1.4.0` package bump is M53's.

### Added — the QE pw.x output parser (v1.4 M52; D195–D197)

The QE pw.x **output** reader (`qe_pw_out`, parser-only — a read format, never a conversion target)
completes the M50/M51 input pair into a full input+output story: a `pw.out` log parses end to end
over the shared `_qe` mapping core, which gains the three output label mappings pinned by
hand-computed fixtures — `RY_TO_EV` (`13.605693122994`, QE's own `RYTOEV`), forces
`Ry/bohr → eV/Å`, and stress from the native `Ry/bohr³` 3×3 tensor (never via VASP's core) flipped
from QE's compression-positive convention to canonical tension-positive `eV/Å³`, with the kbar
column cross-checked within the file (D195). The reader is **version-drift resilient** — both QE
major layouts (6.x and 7.x) parse, keyed on stable anchors + whitespace splits; an unrecognized
layout refuses `QEOUT_UNRECOGNIZED_LAYOUT` and an atom-count-inconsistent step refuses
`QEOUT_INCONSISTENT_STEP` (never a silent partial parse). Convergence is reported honestly: an
unconverged SCF's energy is read present-with-value and flagged with QE's own statement
(`QEOUT_UNCONVERGED` warning). The output's setup echo cross-checks against the input parser's
read of the same run — two parsers, one run, must agree. A torn `pw.out` from a killed run refuses
by default (`QEOUT_TRUNCATED`) and recovers through the existing `truncate_corrupt_tail` scenario
(`truncate_at_last_valid_frame` → `truncate`, keeping the valid prefix, never silent, never the
default). The MLIP flagship (`examples/convert_qe_pw_out_to_extxyz.py`) converts a `vc-relax` run
to a label-complete, validated extXYZ training file (energy/forces/stress/per-step cells); a 10⁴-step
generated MD output streams byte-identical to the whole-file read, and the benchmark harness gains
the `parse_qeout_10k` / `convert_qeout_to_extxyz_10k` rows (measured, not gated). Schema line stays
`1.0.0`; the `1.4.0` package bump is M53's.

### Fixed — M50 code-review follow-ups

- **Bare and paren-wrapped card units are read faithfully instead of silently defaulting to alat.**
  QE writes the per-card unit in three interchangeable spellings — `ATOMIC_POSITIONS {angstrom}`,
  `(angstrom)`, or bare `angstrom` — but the reader recognized only the braced form, so a bare
  `ATOMIC_POSITIONS crystal` / `CELL_PARAMETERS angstrom` fell through to the alat default and
  silently misread the geometry (P1/P3). `_card_unit` now accepts all three; a header with no
  remainder still applies (and records) QE's documented alat default, and a bare *unrecognized*
  token now refuses `QEIN_MALFORMED_CARD` rather than defaulting.
- **A bare `K_POINTS` mode is carried, not dropped.** The same braces-only gap dropped an unmapped
  card's bare header modifier — `K_POINTS automatic` lost the `automatic` mode despite the
  "carried verbatim" contract (P1). The mode now rides the carried entry exactly as `{automatic}` does.
- **Fortran logicals (`.true.`/`.false.`) parse instead of refusing the file.** A namelist logical
  begins with `.`, so it reached the tokenizer's numeric branch and was rejected as a malformed
  number — refusing any pw.x input carrying `tprnfor = .true.`, `tstress = .false.`, etc. The
  logical is now recognized there; the previously unreachable handling in the identifier branch is
  removed.
- **Card error locations point at the correct line** when a card block contains blank lines (the
  count no longer under-shoots by the skipped blanks).

## [1.3.0] — 2026-08-21

Schema version: 1.0.0

### Added — `ambiguous_units` recovery + the LAMMPS dump parser (v1.3 M46; D174–D176)

LAMMPS enters the format family. The `ambiguous_units` recovery scenario (`metal` / `real` / `si`,
parse-time, **never guessed** — an undeclared-units file refuses until the caller supplies
`--recover ambiguous_units=…`, and a dump with a declared `ITEM: UNITS` header fires nothing) rides a
shared `sdk/lammps` core, and the streaming-first dump parser reads the ordinary axes honestly:
image flags carried and reported (with the export-time unwrapping-loss prediction for a target that
cannot hold them), `compute`/`fix` columns carried as reported per-atom customs, the run-time step
carried per frame, and a dump whose atom count varies between snapshots **refused** with the measured
per-frame counts in the error detail (`LAMMPSDUMP_VARIABLE_ATOM_COUNT` — the accumulating v2.0
evidence).

### Added — the LAMMPS dump exporter + write-side units (v1.3 M47; D177–D179)

`lammps_dump` becomes the first **full-axis** format addition since v0.3: read **and** write. The
exporter declares its unit-style requirement on the write capability, so the export-time
`ambiguous_units` refusal reuses the existing pre-flight arm with **no new pre-flight code**; image
flags write back under the reported `ix iy iz` convention (D178); and the identity round-trip is
deliberately *gainy* by exactly one audited, reported column (a numeric `type`). The nightly round-trip
matrix gains the pair, and the read-direction flagship `lammps_dump → extxyz` (relabel-ready) is
demonstrated end to end.

### Added — the LAMMPS data parser + `ambiguous_atom_style` + topology carry (v1.3 M48-S1; D180)

A data file — the single-configuration input/restart — parses with the sibling `ambiguous_atom_style`
scenario (`atomic` / `charge` / `full`; an `Atoms # <style>` comment is honored when present, refused
when absent), and molecular topology (`Bonds` / `Angles` / `Dihedrals` / `Impropers` + every `* Coeffs`
block) is carried verbatim in `custom_global`, never modelled.

### Added — the LAMMPS data exporter + topology write-back + recovery-aware validation (v1.3 M48-S2; D181–D182)

A data file writes with units-for-free (the same `requires_units_style` write declaration), topology
**byte-faithfully** (the carried payload re-emits exactly), and a generated first-appearance type map
audited in the report. `lammps_data` is the first write target whose output cannot self-describe, so
validation gains the additive `reparse_recovery` exporter hook (D182) — the engine re-parses the
written bytes through the recovery context the exporter derived, never a bare parse that would false-
fail. This is the **restart flagship**: `relaxed.extxyz → lammps_data`, the *deploy* arrow.

### Added — `lammps_data` proven full-axis (v1.3 M48-S3; D183)

`lammps_data` is proven a true inverse: the identity round-trip reproduces every column (topology
byte-faithful) with bare `assert_scientifically_equal` over the golden trio; the matrix enrols it as a
**target** for every golden source (a data file cannot bare-parse to enrol as a source — that would
need a silent self-describing default — so source fidelity is carried by the dedicated identity round-
trip); and two latent recovery-engine gaps the enrolment unmasked (a blanket preset feeding the
on-demand fabricative path; a mixed-mass fabrication overwriting real values) were fixed at the
engine.

### Added — LAMMPS real-world hardening as a hybrid corpus (v1.3 M49-S1; D184)

The wild-corpus harness (CIF, then VASP) is generalized a third time: `tests/wild/lammps/` admits
dump/data cases governed by exact issue-code sets + frame count + a new **`roundtrip`
self-consistency oracle** — a file that parses cleanly is re-exported through its own exporter and
re-parsed, and the two canonical objects must agree within tolerance (the LAMMPS-native ground truth
for full read+write formats). An authored-realistic batch spans metal/real units, ortho + triclinic
boxes, typed and element-labeled atoms, compute columns, declared `ITEM: UNITS`, image flags,
molecular topology, a **genuine variable-N deposition dump** (the measured-refusal evidence the v2.0
roadmap cites), and an atom-style-absent data refusal. Batch 1 is self-authored (Apache-2.0); **real
community-contributed LAMMPS files are welcome** into the same harness — see the *Contributing
real-world LAMMPS files* section of the developer guide.

### Added — the 10⁴-frame streaming proof + benchmark rows (v1.3 M49-S2; D185)

A generated 10⁴-frame dump converts to extXYZ **byte-identically** streamed vs. materialized inside
the M12 memory ceiling (the deployment-trajectory format at its ordinary production scale, proven
with the XDATCAR proof's own harness), and `parse_lammpsdump_10k` / `convert_lammpsdump_to_extxyz_10k`
join the Part 8 §4 benchmark table (measured, not gated). Three required engine fixes ship with the
proof, each flagged to the maintainer: the dump parser's timestep carry is emitted as float (the
streamed-vs-materialized byte divergence, one line); the dump sniffer accepts the `ITEM: UNITS` /
`ITEM: TIME` preamble (Xtalate's own exporter output is now re-sniffable); and `convert_stream`'s
write plan refines per-key-classified custom containers against the target's key declarations, so a
colon-scoped per-atom custom (a dump's `lammps_dump:id`) is dropped from the streamed expected object
exactly as the materialized path drops it — a `metadata_preservation` false-fail on every
`lammps_dump → extxyz` streaming conversion is gone.

### Fixed — the v1.2/v1.3 architectural review

The combined v1.2 + v1.3 architectural review (the v1.2 review was folded in here, having been
skipped before the v1.3 cut) audited both the VASP-output (M42–M45) and LAMMPS (M46–M49) work and
folded its fixes back into this release (D64; the package/schema flip was already done at M49-S3, so
no version re-flip). No public API, schema, or CLI-flag shape changed.

- **LAMMPS dump: scaled coordinates with a non-zero box origin decoded to the wrong absolute
  positions.** `xs`/`ys`/`zs` coordinates were mapped to absolute Cartesian (`frac @ lattice +
  origin`) while the unscaled branch worked relative to the lower box corner, so the same
  configuration written both ways parsed to canonical positions differing by the whole origin vector.
  The scaled branch now subtracts the origin, and a fixture-level external-invariant test pins the
  absolute values the self-consistency round-trip oracle structurally could not.
- **LAMMPS data: two distinct atom types sharing one element symbol collapsed to a single output
  type,** orphaning the carried atom-type-indexed `Pair Coeffs` / `PairIJ Coeffs` against a
  renumbered `Atoms` section — silently, falsifying the byte-faithful-topology guarantee. The exporter
  now preserves the source per-atom type numbering whenever topology is carried, with a defensive
  declared-vs-emitted type-count cross-check.
- **vasprun.xml parsed through unguarded stdlib XML.** The reader is hardened with `defusedxml`
  (entity-expansion / XXE refusal) now that VASP output is the first attacker-suppliable upload routed
  to an XML parser.
- **Validation status over-exempted reparse warnings for recovery-assisted targets.** The exemption
  that keeps a `lammps_data` reparse from downgrading on its own units/species/atom-style recovery
  notes was scoped to exactly those codes; ordinary carried-topology / carried-section / carried-image
  warnings now downgrade to `passed_with_warnings` as they do for self-describing targets.
- **OUTCAR reported no lossy notes while silently dropping several sections** (total-charge table, DAV
  steps, `E-fermi`, `NELECT`, k-points, timing, INCAR/POTCAR echo); these are now named in
  `lossy_notes` (P1). The stress sign-convention evidence basis is documented explicitly, with a real
  VASP OUTCAR+vasprun pair fixture ticketed to v1.4 to replace the synthetic cross-check.
- **Web UI: the write-side `ambiguous_units` recovery trigger was mis-ranked as parse-time** because
  the scenario code appeared twice in the resolution-ordering list and `indexOf` returned the first;
  the write-side occurrence is now stage-distinguished so it orders last as intended. The hosted-demo
  privacy notice's "blocking" language is corrected to advisory (it is a client-side notice, not a
  server-enforced gate).
- **Documentation drift:** the README version badge, `docs/ARCHITECTURE.md` current-status + glossary,
  and `docs/API.md` §4 supported-formats list are brought current with the VASP and LAMMPS formats and
  the parser-only extensibility seam; the `[1.2.0]` M43 entry now cites D167 (the OUTCAR intra-step
  ordering correction that shipped uncited).

## [1.2.0] — 2026-08-15

Schema version: 1.0.0

### Added — VASP real-world hardening: the wild corpus admits the two read-only formats with a pair-agreement oracle (v1.2 M45-S2; D172)

The real-world corpus (`tests/wild/`) now admits `vasprun`/`outcar` cases: the CIF stoichiometry
oracle is format-gated to `format_id: cif` (VASP output declares no composition of its own), and a
VASP case is governed by its exact `issue_codes` + `frame_count` and — when it declares a `pair:` —
by the **OUTCAR↔vasprun pair-agreement oracle** (energy/forces/stress/cell/positions must agree;
`electronic.magnetic_moments` is excluded as an OUTCAR-only field, so the oracle asserts the honest
asymmetry). Seven authored-realistic VASP 5.x/6.x fixtures ship (SCF / relaxation / a spin-polarized
pair / NpT-MD with per-step cells / a killed-truncated run / a layout-drift VASP 4.x refusal),
self-licensed Apache-2.0, and `docs/DEVELOPER_GUIDE.md` §5.5 stands up the contribution call for
real community-contributed files. No `src/` change; `SCHEMA_VERSION` stays `1.0.0`.

### Added — OUTCAR magnetic moments become first-class `electronic.magnetic_moments` (v1.2 M45-S1; D171)

A spin-polarized OUTCAR's per-ion moments — the `magnetization (x)` table's `tot` column — now map
first-class to `electronic.magnetic_moments` (μB, collinear, spin-up-positive), closing a latent P1
gap in which the table was silently skipped. The mapping lives in the shared `_vasp` core + the
OUTCAR reader only; vasprun.xml carries no per-ion magnetization block, so a spin-polarized vasprun
legitimately leaves the field `None` (documented correct absence, not a gap). A recognized-but-
malformed magnetization block refuses (`OUTCAR_UNRECOGNIZED_LAYOUT` / `OUTCAR_INCONSISTENT_STEP`),
never partial-parses or defaults a zero; the non-collinear `(y)/(z)` tables are carried verbatim
(mapping deferred to v1.2.1). `SCHEMA_VERSION` stays `1.0.0`.

### Added — VASP-output formats join the standing test surface, and the duplicate-source policy is enforced (v1.2 M44-S3; D170)

`vasprun` and `outcar` now enrol in the nightly round-trip matrix as **sources only** (never
targets — the parser-only seam, D159) and in the report-completeness property sweep, with a
label-presence assertion (per-frame energy + per-atom forces + first-class stress) for the
fully-labeled fixtures. The duplicate-source policy is pinned: Xtalate converts the **one** file it
is given and never cross-reads a sibling vasprun.xml/OUTCAR — silent multi-file assembly is
undeclared input (P1), and the rejected cross-file-reconciliation alternative is recorded. No
`src/` change; `SCHEMA_VERSION` stays `1.0.0`.

### Added — the flagship VASP → extXYZ conversion, proven end to end and at 10⁴ scale (v1.2 M44-S2; D169)

The roadmap §3 stopping point is made runnable: `examples/convert_outcar_to_extxyz.py` drives the
highest-demand MLIP conversion — a VASP OUTCAR into a label-complete training file — through the
ordinary pipeline and prints the Conversion Report (per-frame energy, per-atom forces, first-class
tension-positive stress preserved) *and* the Validation Report, then the extXYZ bytes; `vasprun.xml
--to extxyz` is identical in shape (both feed the shared `_vasp` core). The VASP-output streaming
gate (`test_streaming_memory.py`) now proves a generated vasprun.xml and OUTCAR each stream to
extXYZ with a `tracemalloc` peak a small fraction of the materialized path **and byte-identical
output** (standing rule 3), and three measured-not-gated 10⁴ benchmark rows (`parse_vasprun_10k`,
`parse_outcar_10k`, `convert_outcar_to_extxyz_10k`) record the full-scale figures alongside
XDATCAR's. No `src/` change; `SCHEMA_VERSION` stays `1.0.0` (the `1.2.0` package bump is M45's).

### Fixed — streaming validation now compares the extXYZ stress carry, matching batch (v1.2 M44-S1; D168)

A first-class-`electronic.stress` source streamed to extXYZ (the M44 flagship command) false-failed
`numeric_field_fidelity` with stress `missing: true` and exited 3, because the streaming validator
stubbed the D151 carried-field comparison the materialized engine has had since M40. The streaming
validator now reads the value under the parser's declared `carried_field_keys` carry, reverses the
exporter's declared `stress_output_convention` via the shared `_carried_to_canonical`, and compares
for real — identical to the batch verdict, restoring the streamed==batch invariant (M12 standing
rule 3). No schema/SDK-ABC/`/v1`/CLI-flag change; `SCHEMA_VERSION` stays `1.0.0`.

### Added — OUTCAR reads label-complete as the second read-only VASP-output format, with version-drift resilience and torn-tail recovery (v1.2 M43-S1/S2/S3; D164–D167)

OUTCAR, VASP's per-run log, joins vasprun.xml as a **parser-only** format (always a *source*, never a conversion target — a code's output is a source). The reader is streaming-first and header-eager / ionic-step-lazy, and its field mapping reuses the shared `_vasp` core verbatim so the two VASP readers cannot diverge (D160): Cartesian positions read as-is, per-step `cell.lattice_vectors` from each step's own `direct lattice vectors` block (the NpT form), `electronic.total_energy` = `energy(sigma->0)` (the same quantity as vasprun.xml's `e_0_energy`, with `energy without entropy` carried verbatim), `dynamics.forces` verbatim, and `simulation.source_code` = the version banner. The `in kB` Voigt-6 stress line carries the *same* compression-positive kBar sign as vasprun.xml's stress varray and maps through the shared `stress_from_vasp_kbar(stress_voigt6_vasp_to_full(...))` — pinned by the OUTCAR↔vasprun cross-check (standing rule 4), never assumed. **Version drift is the central concern:** block location keys off stable anchor substrings with whitespace-split column reads (never fixed byte columns), so both VASP 5.x and 6.x layouts read to identical canonical values; an unrecognized layout (`OUTCAR_UNRECOGNIZED_LAYOUT`) or an atom-count-inconsistent step (`OUTCAR_INCONSISTENT_STEP`) is **refused**, never partial-parsed. A killed job's torn tail refuses without a preset and, under the reused `truncate_corrupt_tail=truncate` choice, keeps the valid prefix with the dropped tail recorded as an `OUTCAR_TRUNCATED` warning — no new recovery scenario. New format-prefixed `OUTCAR_*` codes (`OUTCAR_EMPTY` / `OUTCAR_MISSING_BLOCK` / `OUTCAR_UNRECOGNIZED_LAYOUT` / `OUTCAR_INCONSISTENT_STEP` / `OUTCAR_TRUNCATED` / `OUTCAR_ENCODING_ERROR` + warning `OUTCAR_UNMAPPED_LINE_CARRIED`). No schema, SDK-ABC, `/v1`, or CLI-flag shape change; `SCHEMA_VERSION` stays `1.0.0` (D158; the `1.2.0` package bump is M45's).

### Added — the stress spelling is settled: extXYZ reads a 6-number Voigt `stress=`, and the `.traj` stress carry joins the `ambiguous_stress_convention` recovery (v1.2 M42-S4/S5; D162/D163)

Two v1.1-review carry-ins land. **RF-4:** an extXYZ comment `stress=` carrying the **6-number
(Voigt) spelling** now reads — expanded Voigt-6 → full 3×3 via ASE's own
`voigt_6_to_full_3x3_stress` (ASE ordering, deliberately not VASP's) and carried under
`custom_per_frame["extxyz:stress"]` exactly like the 9-number path; a malformed value (neither
6 nor 9 numbers, or non-numeric) still refuses `EXTXYZ_PARSE_ERROR`, now naming the frame.
**RF-8/RF-9:** the M40 stress promise extends to a second real Phase-1 pair — an ASE `.traj`
carrying stress under `custom_per_frame["ase_traj:stress"]` (D18) now **refuses without a
preset** and resolves to first-class `electronic.stress` under one, through the *same*
`ambiguous_stress_convention` scenario (one scenario over the shared stress-carry-key set, not
two); the recorded `Assumption` names the **actual source format** ("ASE `.traj`", never a
hardcoded "extXYZ"). The `ase_traj` `electronic.stress` capability rows flip NONE → PARTIAL on
read and write with the scenario note; the exporter writes a resolved field back through ASE's
calculator-results channel under the declared `ase_sign_convention` (with the
`STRESS_SIGN_CONVENTION_CHANGED` warning) and falls back to the verbatim carry, and a resolved
`.traj → .traj` round-trip validates within the existing M40 stress tolerance base (no
`ase_traj`-specific base invented). No `src/` schema or `/v1`/CLI-flag shape change;
`SCHEMA_VERSION` stays `1.0.0` (D158; the package bump is M45's).

### Added — vasprun.xml reads label-complete: the first read-only format, with VASP stress first-class (v1.2 M42-S2/S3; D160/D161)

vasprun.xml, VASP's XML output file, is the first DFT-*output* format to ship — registered
**parser-only** through Revision 1.43's seam, so it is always a *source*, never a conversion
target. The reader is streaming-first (stdlib `xml.etree.ElementTree.iterparse`: header and
metadata eager, `<calculation>` blocks yielded lazily one ionic step at a time), mapping per-step
positions × cell, `electronic.total_energy` = VASP's extrapolated zero-smearing energy
(`e_0_energy`, the other energy-block scalars **carried**, never substituted), forces verbatim,
and `simulation.source_code`; all field mapping lives in the shared `xtalate/parsers/_vasp/`
core that M43's OUTCAR reader reuses. **VASP stress is first-class:** the file's declared
convention (kBar, compression-positive) is mapped deterministically at the parser boundary —
sign flip and division by the exact factor 1602.1766208 kBar per eV/Å³, recorded in
`parse_notes`/`source_units`, plus the VASP Voigt-ordering helper (deliberately not ASE's, for
M43's 6-component OUTCAR line) — and `ambiguous_stress_convention` does **not** fire for a VASP
source (asking for a choice the file has declared is a false choice). A stress-less run reads
`electronic.stress = None`, never a fabricated zero tensor (P3). New format-prefixed `VASPRUN_*`
error codes (`VASPRUN_EMPTY` / `VASPRUN_MALFORMED_XML` / `VASPRUN_TRUNCATED` /
`VASPRUN_UNSUPPORTED_LAYOUT` / `VASPRUN_MISSING_BLOCK` / `VASPRUN_MIXED_COORDINATE_MODE` /
warning `VASPRUN_UNMAPPED_TAG_CARRIED`), each obeying the §5 error contract. No schema or
`/v1`/CLI-flag shape change; `SCHEMA_VERSION` stays `1.0.0` (D158).

### Added — parser-only formats are first-class: a format may read without ever being a conversion target (v1.2 M42-S1; D158/D159)

DFT-*output* formats (vasprun.xml, OUTCAR) are never conversion *targets* — a code's output is
a source. A `ParserPlugin` may now register with **no** paired `ExporterPlugin`; such a format
is absent from every conversion-target enumeration (targets derive from `exporters()`), so
`convert --to <parser-only-fmt>` refuses with the established unknown/unavailable-target error
— never a new code (D159). The Capability Matrix is keyed by `(format, direction)`, so a
parser-only format holds a read row and **no** write row — the honest "reads, never writes"
declaration surfaced in `xtalate capabilities` as read-only/parser-only. No schema or
`/v1`/CLI-flag shape change; `SCHEMA_VERSION` stays `1.0.0` (D158; the v1.2 plan's stale
"assumed inputs `1.1.0`" premise is repaired — the `1.2.0` package bump is M45's).

## [1.1.0] — 2026-08-13

Schema version: 1.0.0

### Added — the MLIP interchange proof: labeled extXYZ `energy` + `forces` + `stress` round-trip as a governed golden case (v1.1 M41)

The roadmap §2 stopping point, proven end to end and committed under the v0.2 corpus rules: a
licensed extXYZ fixture carrying per-frame `energy`, per-atom `forces`, and a non-diagonal `stress`
tensor (`tests/golden/extxyz/mlip-labeled-2frame/`) round-trips extXYZ → Canonical → extXYZ with
**all three labels first-class** — resolved under the `ambiguous_stress_convention=tension_positive`
preset, validated within the M40 stress tolerance base, and reported. The no-preset refusal is
asserted **substantive-report-identical** across `convert` and `convert_stream` — every report field
byte-identical, each `refusal.message` pinned to its path-appropriate string (the streamed path's
"(the materialized convert)" guidance is the legitimate divergence MASTER_SPEC Revision 1.40
records, scoping the M12 standing rule 3 to substantive content). The nightly matrix and the
report-completeness property test admit the case with **zero suite edits**, and the five formats
that gained neither field show **no regression**. No `src/`, `/v1`, CLI, or frontend change;
`SCHEMA_VERSION` stays `1.0.0` (D152).

### Added — extXYZ stress promotion + the `ambiguous_stress_convention` scenario (v1.1 M40)

The M40 round-trip closure: extXYZ stress becomes a **first-class field** instead of an opaque
carry. On read, a carried stress tensor's sign convention is resolved **only** under the recorded
`ambiguous_stress_convention` recovery choice (`ase_sign_convention` / `tension_positive`; an
undeclared convention refuses — `RECOVERY_REQUIRED` — never interpreted). On write, a resolved
`electronic.stress` is written back to extXYZ reversed to the compression-positive convention the
format's ASE-native files carry, reported as a `STRESS_SIGN_CONVENTION_CHANGED` Conversion Report
warning (the Part 2 §3.7.1 exporter contract firing for a real populated field for the first
time), and an unresolved object's `extxyz:stress` carry still round-trips **verbatim** (no
regression). The resolved round-trip validates within the D151-recorded stress tolerance base, and
the streaming path refuses a stress-carry conversion identically to the materialized path
(standing rule 3). No engine-below-schema, `/v1`, CLI, or frontend change; `SCHEMA_VERSION` stays
`1.0.0` (the package `1.1.0` bump is M41's).


### Added — the hosted demo (v1.1 M39-S1, re-targeted M39-S1b)

- **A public, ephemeral, anonymous hosted demo** on a generic Docker host (Render primary, Fly.io
  the documented alternative): a single container runs the whole stack (Next UI + FastAPI service
  co-located, Tier-0 mode, no external dependencies), behind one exposed port (the platform's
  injected `$PORT` on Render), with a demo policy of a 25 MB upload cap and short retention, and a
  `NEXT_PUBLIC_DEMO_BANNER`-flagged banner (off by default) that funnels larger or private work to
  the CLI and self-hosting. Purely additive deployment work — no schema, SDK, `/v1`, CLI, or
  scientific change; `SCHEMA_VERSION` stays `1.0.0`. Deployment is the maintainer's manual step
  ([`docs/hosted-demo.md`](docs/hosted-demo.md)); the frontend gains `output: "standalone"`
  (additive) to support the combined image. (M39-S1b re-targeted the original Hugging Face Spaces
  deployment — HF withdrew free Docker Spaces; the image itself is host-neutral.)

### Changed — F14/F15 schema cleanups (v1.1 M39-S2)

Two v1.0-review carried-in cleanups to the migration layer, both under the frozen `1.0.0` schema.
**F14** deletes the dead `OCCUPANCY_CUSTOM_KEY` constant so the occupancy custom-key literal has
exactly one schema-layer definition, with a guard test pinning that. **F15** makes
`_promote_occupancy` record a promotion only when at least one frame actually received the value —
a malformed mapping now keeps its carry-through and gets no `Promoted …` note, and a mixed mapping
names only the frames that received it. `SCHEMA_VERSION` stays `1.0.0`.

### Added — the `max_frames` cap made real: bounded materialization + a `422 FRAME_LIMIT_EXCEEDED` gate (v1.1 M39-S3)

The advertised `GET /v1/limits` `max_frames` cap — documented as *advisory* by the v1.0 review
because no enforcing check existed — is now enforced, closing that finding. The library gains an
additive `max_frames` seam on the frame-reading paths: `convert_stream` counts as it streams and
raises `FrameLimitExceeded` mid-stream (partial output discarded), and `parse_with_recovery`/discovery
run a bounded streaming count pass so an over-cap file is refused *before* it is materialized. Plain
XYZ gained a real streaming reader so the count pass streams it too — every trajectory-capable parser
now streams. The HTTP service passes `settings.max_frames` through every materializing path (inspect,
convert, recovery preview, reference resolution) and translates the exception to
`422 FRAME_LIMIT_EXCEEDED` with `frame_count`/`max_frames` details. No schema change;
`SCHEMA_VERSION` stays `1.0.0`.

### Changed — demo free-tier hardening + Web UI fixes + the completion signal (v1.1 M39-S4)

A demo-facing hardening pass plus two Web UI fixes and a new completion signal, all on the frozen
`1.0.0` schema: **no engine, `/v1`, CLI-contract, or schema change** (the CLI gains one *additive*
documented flag), so `SCHEMA_VERSION` stays `1.0.0`. The two demo-only values live **only** in the
`deploy/demo/Dockerfile` env — the shipped app keeps its own defaults (backend 100 MB /
`report_retention_days=30`; the library + CLI have no cap).

- **A1 — the hosted demo's upload cap drops from 25 MB to 10 MB** (all three
  `XTALATE_MAX_UPLOAD_BYTES` occurrences incl. the build stage, so the Next proxy ceiling
derives as 18 MB). **A3 — demo retention tightens to uploads 1 h / outputs 1 h / reports 1 day**
  (`XTALATE_REPORT_RETENTION_DAYS=1` joins the runtime env; the 1-day ≥ 1-h invariant holds).
  Both are Render-free-tier posture: the box has no persistent disk, so retention only bounds
  storage within one uptime window, and a 10 MB cap bounds the inline-queue convert's memory
  spike. Config-only — no contract or behaviour-shape change, no D-log entry, no MASTER_SPEC
  revision (stated in the commit body per the Revision 1.27 rule). `docs/hosted-demo.md` and the
  README/self-hosting pointers now say the new numbers.
- **A2 — a client-side upload size pre-check (app-wide).** The drop zone refuses a file already
  over the live `GET /v1/limits` ceiling *before* any bytes leave the browser, through the same
  `FILE_TOO_LARGE` envelope + self-hosting funnel the server 413 renders — so an oversize file
  can no longer die at the Next proxy as an opaque 500/`ECONNRESET` (the D112 proxy-ceiling
  rule). The server 413 stays the backstop for the in-limits window and when the limit is
  unknown. Config/UX only — no D-log entry.
- **B1 — form controls are readable in dark mode (app-wide).** A base-layer rule themes bare
  `input`/`textarea`/`select` color + background with the semantic tokens (scoped to leave
  buttons, file pickers, and checkboxes/radios alone), and dark mode sets `color-scheme: dark`
  so native widgets render correctly — fixing the whole class (recovery lattice/list/scalar
  fields, the format-override select, the tolerance-profile picker) rather than per-field
  patches. Presentation-only — no D-log entry.
- **B2 — confirm before record in the convert flow (app-wide).** Clicking a target's Convert now
  opens an explicit inline confirm step (the recovery-wizard card idiom, not a modal) reusing
  the pre-flight preview as its content, with a final **Convert** and a **Cancel**;
  `POST /v1/convert` fires only on the final Convert. Root cause: with the inline queue the
  convert POST runs the whole conversion synchronously and writes a **completed** record before
  returning, so an exploratory click committed a history row; completed conversions belong in
  History (audit, P1), so the fix is not committing exploratory clicks, not hiding records
  (D147, MASTER_SPEC Revision 1.36). The recovery path is unchanged: confirm → POST →
  `awaiting_recovery` → decision cards.
- **C — the completion signal (app-wide; D148, MASTER_SPEC Revision 1.37).** A purely additive
  UX affordance on both surfaces: the job page's non-terminal → terminal transition fires a
  **synthesized WebAudio two-note chime** (no audio asset) and a **browser Notification**, on by
  default with a persisted bell/bell-off mute toggle in the header (permission requested only
  when the user enables the signal, never on page load); and `xtalate convert` rings the
  terminal bell on stderr when it finishes — a converted file *or* a refusal — only when stderr
  is a TTY, with `--no-bell` and the global `XTALATE_NO_BELL` env var as opt-outs. Both channels
  degrade independently; neither available ⇒ the page's honest completion states are unchanged.

### Fixed — the v1.1 architectural review

The pre-tag review (folded into 1.1.0 per D64, as every version's review has been): five parallel
audits — the frame cap + the plain-XYZ streaming rewrite, extXYZ stress read/write/capability, the
stress-convention recovery/preflight/validation, the MLIP interchange proof + release surface, and
the frontend/hosted demo — confirmed the v1.1 *code* sound under direct execution. The only findings
were minor diagnostic/documentation regressions, one completion-signal coverage gap, two
record-completeness gaps, and one deliberate-scope cross-format inconsistency (ticketed to v1.2);
no critical or scientific-data-loss defect.

- **Plain-XYZ encoding errors name their location again.** The streaming reader re-raised
  `XYZ_ENCODING_ERROR` without the within-line byte offset the v1.0 whole-file path carried; the
  raised issue now reports it in `location`, matching the module docstring's promise (a new test
  pins it).
- **Two docstrings stopped overclaiming.** `convert_stream` no longer claims the HTTP service
  enforces the frame cap through it (the service enforces only through the materialized count-pass
  seams; `convert_stream`'s own cap serves the CLI/direct-SDK streaming path), and the streaming
  SDK's "before materializing" memory guarantee is now scoped to parsers that implement
  `parse_stream` — a trajectory-capable parser (`max_frames=None`) must stream for the cap to bound
  peak memory.
- **The dual-source extXYZ stress export warns instead of silently dropping.** When a differing
  `extxyz:stress` carry coexists with a populated `electronic.stress`, the exporter fires a
  `STRESS_CARRY_DROPPED` `ExporterWarning` rather than dropping the carry's numbers with no report
  entry.
- **Resolve-and-retry arms the completion signal.** A conversion relaunched from a refused record's
  **Resolve and retry** now arms the chime/notification before navigating, matching the file-page
  launch — closing the "launched a job and switched away" gap the signal exists for.
- **ASE `.traj` stress promotion and the 6-number extXYZ Voigt read are ticketed to v1.2.** Two
  deliberate M40/D18 scope boundaries — the `ambiguous_stress_convention` machinery wired to extXYZ
  only, and ASE's 9-number-only `stress=` read — are scheduled forward rather than expanded into a
  release whose clock is running; the data is never lost (verbatim carries).

## [1.0.0] — 2026-08-10

Schema version: 1.0.0

### Fixed — the v1.0 architectural review

The pre-tag review (folded into 1.0.0, as every version's review has been): five parallel
audits over everything v1.0 shipped confirmed the machinery sound and fixed the gaps they
found — all outside the frozen engine, so the pre-release nightly-green window is undisturbed.

- **The golden corpus proves the migration again.** Every `0.1.0`-stamped golden expectation
  had been mechanically rewritten to the post-migration shape (real occupancy values in the four
  CIF cases, a spurious `occupancies: null` in the other nine) while still stamped `0.1.0`, so the
  corpus-wide `0.1.0 → 1.0.0` proof never exercised the occupancy move. All thirteen are restored
  to the genuine pre-freeze shape, and a new governance check fails if a `0.1.0`-stamped
  expectation ever carries a `1.0.0`-only field again.
- **The reference plugin joins the strict type gate.** `mypy` now analyzes
  `plugins/example-format/src` (it was silently absent from the gate's file list while the
  add-a-format guide billed the plugin as the reference to copy).
- **The parse-warnings band joins the theme system.** The one surface that escaped the dark-mode
  tokenization — the amber parse-warnings band on the inspect page, a loss-signaling surface —
  now renders on the `--cb-warning` tokens in both themes.
- **Record-page back navigation keeps the file in hand.** Arriving at a conversion record with
  a live `file_id`, the back control returns to that file's page instead of unconditionally to
  history.
- **The dependency drill record corrected.** The `sharp` npm override is outside `next`'s
  declared optional range (`^0.35.0` vs `^0.34.3`) — the drill record claimed otherwise; a
  dated addendum states the fact, the dormant exposure, and the condition for revisiting.
- **README told the truth again** about occupancy (first-class since the freeze, not a
  namespaced carry-through) and dropped its version-frozen section titles; two `src/`-touching
  cleanups found by the review are ticketed to v1.1 rather than fixed mid-freeze.

### Audited — M38: the v1.0 definition-of-done audit (the release packaging deliberately deferred)

The finish-line review for the 1.0 release. It walks MASTER_SPEC Part 10 §6 — *"this list is the
finish line; nothing else is"* — line by line and resolves each line to a **committed evidence
artifact**, so the release record shows *"here is the proof we're done,"* not an unverified checklist.
It adds **no product feature and no engine change** (`src/xtalate/` is untouched, so the pre-release
nightly-green window is undisturbed) and the canonical `schema_version` stays `1.0.0`. **The release
packaging — the version bump `0.7.0 → 1.0.0`, the CHANGELOG 1.0.0 release entry, the announcement, and
the `git tag`/publish — is deliberately deferred to after a v1.0.0 architectural review** and is not
in this milestone; the package version stays `0.7.0`.

- **The §6 evidence artifact, [`docs/release/DOD_CHECKLIST_v1.0.md`](docs/release/DOD_CHECKLIST_v1.0.md).**
  Each §6 line resolves to a file, a passing test, a CI run, or a marked ⏳ maintainer step. The two
  halves a build session cannot execute — the 30-day nightly-green wall-clock and the real
  *non-author* reproduction run — are marked ⏳ with their current state (the running green count; the
  committed reproduction procedure), never silently ticked.
- **A complete, CI-enforced project-level [`ATTRIBUTIONS.md`](ATTRIBUTIONS.md)** — the one real gap the
  audit found (only a test-*data* attributions file existed). It records every runtime dependency and
  its license (read from installed package metadata, not guessed); a completeness test
  (`tests/test_attributions.py`) fails CI if a declared dependency is missing a row.
- **A four-surface worked-example reproduction** — the three canonical worked examples reproduced on
  library, CLI, HTTP API, and Web UI from the *published* docs only, with a committed
  [`reproduction-procedure.md`](docs/release/reproduction-procedure.md) a real non-author can follow.
  It found and fixed one reproduction-breaking docs defect (a stale upload route in the quickstart).
- **A docs↔code drift review as a release blocker.** Every published doc was content-diffed against the
  authoritative code surface (versions, endpoints, error codes, CLI flags, recovery scenarios, env
  vars, SDK contracts); four drifts were found — one reproduction-breaking (an invalid `--recover`
  example), three minor — and **all fixed in docs**, zero engine change. A drift needing a code change
  would have been reconciled docs-side and ticketed, never fixed mid-freeze.

### Security — M37: the v1.0 security, performance, and operations discipline pass

A hardening and operations-readiness milestone for the 1.0 release. It adds **no product feature and
no engine change** (`src/xtalate/` is untouched, so the pre-release nightly-green window is
undisturbed) and the canonical `schema_version` stays `1.0.0`; every drill leaves a committed,
re-runnable artifact.

- **A published security policy, [`docs/SECURITY.md`](docs/SECURITY.md).** Disclosure via GitHub
  private vulnerability reporting (no personal contact address), a supported-versions table, a
  standing confidentiality / hostile-input / abuse threat checklist, and a self-hoster deployment
  note — also the project's GitHub Security-tab surface.
- **A security review with a files-as-data audit.** Every place untrusted bytes meet an interpreter
  is enumerated and shown to be treated as data, not code (no `eval`/`pickle`/`yaml.load`/`exec` over
  the wire); the two audit hits are shown benign. A resource-cap regression test pins the upload-byte
  (`413 FILE_TOO_LARGE`) and active-job (`429 TOO_MANY_ACTIVE_JOBS`) caps the service actually
  enforces, and a deterministic parser-fuzz seed corpus asserts the graceful-failure contract across
  every built-in parser. `pip-audit`: clean.
- **All 12 open Dependabot advisories cleared** (all in the `frontend/` npm tree; the Python
  library/CLI and backend carry none). Resolved by pinning patched versions through npm `overrides`
  (postcss, sharp, js-yaml, vite, esbuild) plus a `vitest` 2→3 bump for the one critical advisory
  with no 2.x remedy — lockfile-only, no product-behaviour change; `npm audit` reports 0.
- **Operations drills shipped as scripts + runbooks + captured proofs.** A backup/restore drill
  ([`docs/ops/restore-drill.md`](docs/ops/restore-drill.md)) and a byte-expiry / report-retention
  drill ([`docs/ops/lifecycle-expiry.md`](docs/ops/lifecycle-expiry.md)) each demonstrate the
  application side in-session, with the real-deployment-bucket run documented as the maintainer step.
- **A performance regression tripwire.** Nightly benchmarks now flag any metric that regresses
  more than 20% against its trailing 14-day median (per pinned runner), gated so it stays a clean
  skip until the maintainer registers the runner. Absolute Part 8 budgets remain; this catches
  *creep* under budget.
- **Honesty fix — the advertised max-frames cap is documented as advisory, not enforced.** The
  security review found `GET /v1/limits`' `max_frames` had no enforcing check
  (`FRAME_LIMIT_EXCEEDED` existed in no source file). Rather than change engine behaviour during the
  release freeze, the limit is now documented as an advisory hint (real per-job bounds are memory via
  the streaming core, wall-clock via the job timeout, and input via the upload byte cap), with the
  discrete gate filed as a v1.1 ticket. No safety change.

### Added — M36: the reference plugin and its compatibility canary

Proof that the frozen 1.x Plugin SDK is buildable-on from **outside** the wall — the v1.0 discipline
claim *"the SDK is stable when someone outside the wall can build on it,"* made concrete with a
first-party stand-in. **No product feature, no engine change** (`src/xtalate/` is untouched), and
the canonical `schema_version` stays `1.0.0`.

- **A published reference plugin, `plugins/example-format/` (`exfmt`).** A complete, deliberately
  simple format that exists to be **copied**: a single-frame `<symbol> <x> <y> <z>` text format with
  a magic header and an optional per-frame label line, shipped as a **separate installable
  distribution** (`xtalate-example-format`) built **only** against the public SDK (`xtalate.sdk` +
  `xtalate.schema`) — an `import-linter` `forbidden` contract proves it imports no internal layer.
  It carries a parser, an exporter, golden cases with licensed manifests (a no-label identity case
  and a labeled case), and its own end-to-end test suite.
- **The plugin teaches loss honestly (the thing `toyfmt` could not).** `exfmt` reads the label into
  `user_metadata.custom_per_frame['exfmt:label']` but its exporter **cannot write it back**, so it
  declares that container `NONE` with a note — and a labeled file reports that key `removed` in
  pre-flight, before any bytes are written, rather than promising it and dropping it. `NONE` (writes
  nothing) and `PARTIAL` (writes some) are surfaced as the two honest shapes of "less than `FULL`",
  the central lesson of the finalized add-a-format guide.
- **The compatibility canary in CI (risk R12's named mitigation).** Every PR installs the reference
  plugin **before** `lint-imports` (so its forbidden contract is evaluated) and runs its suite as a
  **required** check — unlike `toyfmt`'s skip-if-absent fixture. A core change that breaks the frozen
  SDK now **fails the build**: `lint-imports` catches a structural break (reaching past the wall) and
  the pytest canary catches an attribute/signature-level break of the frozen surface — complementary,
  neither subsuming the other. Demonstrated to fail on a deliberate SDK-breaking commit, then
  reverted; the real branch is green.
- **`exfmt` participates in the nightly round-trip matrix, source and target, with zero core
  changes.** An installed exporter is a matrix target automatically; enrolling it as a source is one
  test-infra entry (`tests/roundtrip/_matrix.py`), registry-gated so a plain checkout without the
  plugin stays green. It also appears in `xtalate capabilities`, `GET /v1/capabilities`, and the
  `/formats` explorer — the P6 payoff, visible.
- **The add-a-format guide is finalized around real code.** [Developer Guide
  §5](docs/DEVELOPER_GUIDE.md#5-adding-a-format) and CONTRIBUTING now point every step —
  implement, declare honestly, golden cases, identity round-trip, table row — at the reference
  plugin's files, and reposition `toyfmt` as the minimal discovery proof (copy `example-format`, not
  `toyfmt`, when building a real format).

### Changed — Addendum before M36: frontend redesign (UI/UX only)

An enhancement pass over the Web UI (`frontend/`), taken before M36 as an **addendum, not a
milestone**: it makes the interface more polished and professional while staying simple, clean, and
usable for a broad audience — researchers, students, and non-technical users alike. It is
**presentation-only**. The engine (`src/xtalate/`), the `/v1` API (`backend/`), the Canonical Model,
the capability declarations, and every conversion/validation/recovery behaviour are **unchanged**;
the canonical `schema_version` stays `1.0.0`. The binding invariants held throughout: no silent loss
(P1), the `--cb-*` loss palette keeps its one-meaning-each semantics with colour never the sole
carrier, and the formats explorer stays generated from `GET /v1/capabilities` (D103).

- **A real light/dark theme (S1).** The neutral chrome moved to CSS-variable-backed semantic surface
  tokens (`surface`/`raised`/`well`, `strong`/`body`/`muted`/`faint`, `line*`, `inverse*`, `accent*`),
  defined once and aliased in Tailwind, so one flip re-skins the app. Dark mode ships as an explicit,
  `localStorage`-persisted `data-theme` choice (default light, no-flash before first paint), with
  dark **surfaces** *and* surface-aware `--cb-*` values so every rendered pair clears WCAG AA in both
  themes — the `globals.contrast.test.ts` guard now runs the full battery against each theme. This
  supersedes the earlier decision to defer dark mode; the light UI is byte-for-byte unchanged.
- **A consistent app shell and back-navigation (S2).** A shared header (wordmark home, primary nav,
  theme toggle) rendered once for every page, and a predictable left-arrow back control that
  navigates by route hierarchy rather than raw browser-back, replacing the old ad-hoc per-page links.
- **A primary-action system (S3).** A shared `Button` primitive with `primary`/`secondary`/`ghost`/
  `destructive` variants gives forward-moving actions (Upload, Convert, Download, Finish) one
  unmistakable accent treatment while secondary and destructive actions recede. The accent is a
  forward-action colour only — never a loss signal — and its foreground/fill pair is contrast-guarded
  in both themes.
- **More readable reports at scale (S4).** A summary band elevates the count chips to an at-a-glance
  overview, and the two floodable sections — Warnings and a lengthy Removed — group same-typed rows
  into **expanded-by-default** disclosures. Grouping only engages when a key repeats, and because the
  disclosures start open and only re-parent rows (never filter or truncate), the never-buried promise
  holds: no individual loss row is hidden behind a click, and the summary counts stay always-visible.
  Complements the existing per-frame frame-range collapse.
- **A File Format Guide on `/formats` (S5).** The per-format detail page now leads with plain-language
  editorial context — what the format is, who uses it, what it stores, its strengths, trade-offs, and
  limitations — rendered *beside* the generated capability grid so one page tells the whole story. The
  prose is first-party editorial content, never derived from the capability declaration; a format the
  guide has no entry for (e.g. a plugin) shows an honest note and its generated grid still stands
  alone, preserving the plugin-zero-change guarantee (P6).
- **An accessibility & UX sweep (S6).** A single global `:focus-visible` baseline gives every
  interactive element a consistent, theme-flipping keyboard-focus ring (the bespoke component rings
  still override it via cascade-layer order, so there is no double indicator); contrast is audited in
  both themes, the layout is verified responsive down to a 375 px phone, and the shell, theme toggle,
  and disclosures are all keyboard-operable.

### Changed — M35: the v1.0 contract freeze (schema `1.0.0`, the public surface frozen for 1.x)

The first v1.0 milestone freezes the public surface — the Canonical Model, the plugin SDK, the
`/v1` REST contract, and the documented CLI — as the stable 1.x contract: within 1.x each
evolves **additively only**, and the freeze itself was the last free breaking change.

- **The canonical schema is `1.0.0`, and site occupancy is first-class.** `atoms.occupancies`
  (`list[float | None] | None`) replaces the `user_metadata.custom_per_atom["cif:occupancy"]`
  carry-through, closing the one schema gap the spec had left open. A stated value, a per-site
  unknown (CIF `?`/`.`), and "no column at all" are now three distinct statements (P3). The
  `CIF_OCCUPANCY_NOT_MODELLED` warning is retired; `PARTIAL_OCCUPANCY_NOT_REPRESENTED` fires
  capability-gated — silent only for a target that declares it can write the field.
- **A real `0.1.0 → 1.0.0` migration** (`xtalate.schema.migrations`). `migrate()` carries a
  stored older object forward and stamps exactly one `ConversionRecord(operation="migrate")` —
  a forward migration is recorded provenance, never a silent rewrite; `load_canonical()`
  accepts str/bytes/dict and refuses an unknown or future schema version. Golden-corpus
  expectations stay authored at `0.1.0` and load through the chain, so the corpus exercises
  the migration on every run; a committed before/after fixture pair pins the transform.
- **The plugin SDK is declared stable.** The public ABCs (`ParserPlugin`/`ExporterPlugin`, the
  streaming surface, `ParseResult`/`ParseIssue`/`ParseError`, `FormatCapabilities`) are the
  frozen 1.x contract: additive-only within 1.x, `_`-prefixed internals unfrozen, a breaking
  change means 2.0. The old instability warnings are replaced by the stability promise across
  the published docs.
- **The `/v1` REST contract and the CLI are frozen.** `docs/openapi.json` is the versioned,
  machine-readable `/v1` contract; the additive-evolution policy is published (new formats and
  scenarios arrive as *values*, never new endpoints); documented CLI flags and the 0–5
  exit-code ladder are frozen surface (`docs/cli.md`).
- **The SemVer promise is published** (README "Versioning and stability"): the protected
  surface named, and the two version axes decoupled — the *package* version moves every
  release, the canonical `schema_version` only on a schema change behind a real migration.
  Every release entry's `Schema version:` line is mandatory and CI-guarded
  (`tests/test_changelog_schema_version.py`).

## [0.7.0] — 2026-08-02

v0.7 — **"Feature-complete."** The version that finishes the product surface of Parts 6–7 and cuts
the release that declares them done — **without** v1.0's freeze. The Web UI grows from v0.6's honest
placeholders into the full workflow: interactive recovery decides a paused conversion **in the
browser**, a failed-validation download is gated by an honest acknowledgment rather than a raw
envelope, and the engine's own knowledge becomes browsable through a formats explorer and a history
page. The whole `docs/` corpus renders as a static site with a per-code error reference every
`documentation_url` resolves to, and **self-hosting becomes the primary supported deployment** — a
hardened production compose file, an honest backup posture, and a walked zero-SaaS review. The
library, CLI, and `/v1` service are unchanged; the plugin SDK and the REST contract stay **unfrozen
until v1.0** (risk R12), and the canonical schema stays `0.1.0`.

### Added

- **Interactive recovery in the browser (v0.7 M31).** The wizard step of Part 7 §3, where the
  project's philosophy meets a human — **consent and provenance as the same artifact** (P4). A paused
  `awaiting_recovery` job renders one **decision card per unresolved scenario, in the engine's own
  dependency order**, built from the envelope's `awaiting_recovery` block — never an option the engine
  would reject, and **never a preselected default** (a component invariant with its own test). Each
  card carries the catalog's parameter widgets (with a generic `parameters_schema`-driven fallback for
  a plugin scenario) and an **Assumption preview**: the exact `description` string that will be
  recorded, computed by the engine itself through a new `ConversionEngine.preview_recovery` and
  `POST /v1/jobs/{job_id}/recovery/preview`, so the preview cannot drift from the record it previews.
  Resume is `POST /v1/jobs/{job_id}/recovery`; an unoffered choice is `422 INVALID_RECOVERY_CHOICE`
  carrying `details.offered_choices`. **Declining is first-class** — "Cancel conversion" is always
  present, and a decline cancels the paused job rather than inventing a default. A "Why does this
  matter?" progressive disclosure explains each scenario in plain language, its copy held in one
  coverage-linted constants file so a new scenario without an explanation fails CI. The flagship
  end-to-end journey drives the whole path — upload a lattice-less trajectory, convert to POSCAR,
  resolve the lattice and frame decisions in-browser, reach the record — in a real browser against the
  live stack.
- **The failed-validation acknowledgment gate, and resolve-and-retry (v0.7 M32).** Both are
  **access-as-honesty**. When a completed conversion's record carries `download.requires_ack`, the
  download control is **replaced** by a gate that **names the failed checks** — pulled from the
  Validation panel's own rows, not re-derived — and states plainly that acknowledging means taking a
  file that failed verification, with the record continuing to show the failure afterward. Confirming
  re-requests the download with `?acknowledge_validation_failure=true`; the UI never teaches the URL
  workaround (standing rule 1). And a **refused** record is no longer a dead end: "Resolve and retry"
  re-enters the M31 wizard with the **same file and target** as a fresh `POST /v1/convert`
  (`allow_recovery: true`) — the refused record stays immutable history, the retry is a new
  conversion. The re-validate profile picker lands here, so a record can be re-thresholded against a
  different named tolerance profile.
- **The formats explorer and conversion history (v0.7 M33).** Two read-only pages that put two
  principles **on screen**. `/formats` (Part 7 §2.7) renders the Capability Matrix as a browsable grid
  **generated from `GET /v1/capabilities`**, never hand-authored — so it **cannot drift** from the
  running instance's registry, and an installed **plugin format appears with zero UI changes** (the P6
  payoff, visible). A detail view shows read/write declarations, `required_fields` framed as
  *"converting into this format requires…"*, `max_frames`, and `lossy_notes`. `/history` (Part 7 §2.6)
  is a cursor-paginated table from `GET /v1/history` with per-row loss visible at one-line density and
  the honest **expired-bytes** state: an expired upload's **report stays readable and listed** with
  download honestly unavailable — *reports outlive bytes, now visible in the UI* — while a record past
  the 30-day report-retention window leaves history outright rather than lingering as an empty husk.
- **The rendered docs site and a per-code error reference (v0.7 M34).** The committed `docs/` Markdown
  builds the `/docs/*` static site — **one source, two renderings, no second corpus** — adding a
  quickstart, the CLI reference (Appendix A), and an **error-code reference with a resolvable section
  per code**, the source of truth for *which* codes exist being the code itself
  (`backend/error_codes.py` → a drift-guarded, completeness-scanned `docs/error_codes.json`), not a
  hand-list that can drift. Every `documentation_url` the error envelope has emitted since v0.5 now
  **resolves on the built site**, enforced from this version forward by a coverage lint (a new code
  without a page fails CI) and an end-to-end journey that follows a real error's anchor to its rendered
  section.
- **Production self-hosting as the primary supported deployment (v0.7 M34).** A hardened
  `docker-compose.prod.yml` — the service image's two entrypoints (API + worker) plus an ephemeral
  Redis, with **external** PostgreSQL and S3-compatible object storage, **no dev bind mounts**, and
  **no weak default credentials** (every secret is a required environment reference; the compose fails
  loudly if one is unset). Two CI guards ride with it: one binds `.env.example` to the real config
  surface so it neither omits nor invents a knob, and one proves the compose file commits no secret and
  keeps its production shape. A **self-hosting guide** on the docs site states the deployment, the
  reverse-proxy edge, and the **backup posture honestly** — nightly `pg_dump`, an RPO of ≤ 24 h stated
  plainly (near-zero where WAL archiving is available), object storage deliberately not backed up — and
  documents the structured-logging that ships alongside the specified-but-not-yet-implemented
  Prometheus `/metrics` endpoint and its alerts. The **zero-SaaS review** (Part 9 §5.4) — every feature
  works self-hosted with no external service dependency — is walked as an auditable checklist on the
  guide, not merely asserted.

### Fixed — the v0.7 architectural review

Folded into 0.7.0 before the tag (the review-inside-the-version rule, `docs/private/DECISIONS.md`
D64); see D100–D113 and MASTER_SPEC Revisions 1.26–1.29.

- **The recovery wizard speaks the Part 7 §3.2 design language (D106).** Decision-card options show
  the plain-language labels ("Build a box around the atoms") with the machine code beside them, from a
  coverage-linted table; card order is now the engine's own resolution order, **exported** through
  `docs/vocabulary.json` and consumed from it rather than a hand-copied array — which also fixed a
  live bug where a `missing_species` pause rendered *last* instead of first. A failed Assumption
  preview is an explicit rendered state, and "Confirm and convert" is gated on a successful preview of
  the current choices, so consent is never taken without the record in view.
- **Resolve-and-retry keeps the refused record's own semantics (D107).** "Resolve and retry" now
  threads the refused record's **own** `mode` and tolerance profile — read from the fields the
  provenance strip renders — so a strict-mode refusal re-runs strict, not silently re-thresholded to
  the permissive default; and history's "Open record" threads the live `file_id` forward so a refused
  record reached from history can retry the upload still in hand instead of degrading to a fresh
  upload.
- **The per-frame warning flood is one line, not a thousand (D108).** A trajectory carrying a
  calculator result with no canonical home (`ASE_TRAJ_UNMAPPED_RESULT_CARRIED`) emitted one identical
  warning **per frame** — 1000 frames, 1000 lines — on the CLI's `inspect`, the Conversion Report's
  `warnings`, and the Web UI. A new `sdk.collapse_frame_issues`, applied at the discovery, conversion,
  and validation report-assembly seams, collapses them to a single line naming the frame range
  (`… (frames 0-999)`): the loss reported once and in full (P1), never a thousand times.
- **The capabilities grid's ✓/✗ columns are legible (D109).** The "format cannot express this" glyph
  darkened from pale gray to slate for a clear contrast against the green "full" glyph — still
  visually calm, with red kept reserved for `removed`/`fail` loss (the §4 vocabulary is unchanged; the
  green is already at the brightest that clears the automated WCAG-AA gate).
- **A validation check row can't be lost to a React key collision (D110).** `ValidationReportPanel`
  and `AckGate` keyed rows by `check_id` alone; a duplicate key silently drops a sibling. Rows are now
  keyed by `check_id` + index (as the same files already do for `reparse_issues`), with a regression
  test — a reported fidelity check can never vanish from the panel that exists to show it.
- **The reverse proxy's body-size limit is documented (D111).** A self-hosted reverse proxy caps
  request bodies (nginx defaults to 1 MB, `client_max_body_size`); the self-hosting guide tells
  operators to raise it to `XTALATE_MAX_UPLOAD_BYTES`. _(D111's original claim — that "nothing inside
  Xtalate imposes a sub-100 MB cap" — was mistaken and is corrected by D112 below: the Web UI's own
  proxy did.)_
- **Uploads over 10 MB no longer fail with an opaque 500 (D112).** Next.js caps a proxied request
  body at **10 MB** by default (`middlewareClientMaxBodySize`); a larger upload was silently truncated,
  the multipart stream to the API broke (`ECONNRESET`), and the browser saw a bare `500` — never the
  app's own `413`. `next.config.mjs` now raises the proxy body ceiling above the backend's upload limit
  (read from `XTALATE_MAX_UPLOAD_BYTES`, passed to the frontend in compose), so the **backend is the
  sole gate**: an over-limit upload is refused with an honest `413 FILE_TOO_LARGE`, and an in-limit one
  is never truncated (P1). This corrects the prior review's misdiagnosis (D111), which had blamed only
  the operator's reverse proxy; the self-hosting guide now documents **both** limits.
- **`split_all` is declined over HTTP instead of silently dropping every file (D113).** Splitting a
  trajectory into one file per frame (`frame_selection=split_all`) was offered in the Web UI but the
  single-download service had no multi-file delivery — the runner stored only `result.output` and
  dropped the per-frame `result.outputs`, so the conversion "completed" with **nothing to download**,
  and the merged validation carried every file's checks (1000 frames → 9000 rows, the "validation
  printed a thousand times" flood). The engine now takes an `output_multifile` flag (Part 4 §3.3,
  "offered when the job's output mode permits multiple files"): the CLI writes a directory and keeps
  `split_all`; the HTTP service declares a single-file sink, so `split_all` is neither offered in the
  recovery pause nor accepted if posted directly (it refuses as `INVALID_RECOVERY_CHOICE`, never a
  dropped output). `_merge_split_validations` now collapses to one row per check (worst across files,
  file span retained), fixing the CLI split report flood and the true root of D110's key collision.
- **The version's record ships with the code (F1/F2; D100–D105, Revisions 1.26–1.27).** v0.7 (M31–M34)
  had shipped with no D-log entries and no spec revisions, and the live `recovery/preview` endpoint
  existed only in `docs/openapi.json`; the record is backfilled and the endpoint documented into the
  spec (Part 6 §2, §3.2) and `docs/API.md`. A new standing rule closes the thrice-observed gap: a
  milestone merge includes its D-log entry and, for a Part 6/7/9 surface, its spec revision, in the
  same change.

### Notes

- **Feature-complete against Parts 6–7 — and what is deliberately not in it.** v0.7 closes the product
  surface: the engine, the CLI, the `/v1` service, and the Web UI (upload → inspect → convert →
  recover → record → download, plus formats and history), rendered docs, and a first-class
  self-hosting deployment. **Advisory surfacing is the named cut** (carried from M31-S3): the recovery
  feedback aggregation shipped in v0.5 as a read-only, metadata-only Python aggregation, and the seam
  to surface it in the UI is in place, but the aggregation-fed rendering is **deferred to post-1.0** —
  no default ever changes because of those statistics (P4 is untouchable by construction), so shipping
  the seam without the surfacing costs no honesty. Nothing from v1.0 is anticipated here.
- **This release is not the freeze.** The plugin SDK and the `/v1` REST contract are **not** frozen
  until v1.0 (a pre-1.0 minor may still break them, risk R12); the canonical schema is unchanged at
  `0.1.0`. v0.7 finishes the product surface; v1.0 is the discipline pass.
- **`CITATION.cff` now can't drift silently.** A new guard binds the citation file's version to the
  package version, closing the class of miss that let it sit at `0.4.0` through two releases (D99); the
  three version declarations (`pyproject.toml`, `xtalate.__version__`, `CITATION.cff`) now fail CI
  unless they agree.
- Publishing (the git tag, the PyPI upload, and the GHCR release images) remains the maintainer's
  manual release step.

## [0.6.0] — 2026-07-27

v0.6 — **"Humans."** The Web UI: the whole upload → inspect → convert → record → download journey
in a browser, as a **faithful presentation layer** over the `/v1` service — no scientific logic in
the client, every number and reason on screen the engine's own, rendered verbatim, and the loss
report placed where it cannot be missed. The library, CLI, and service are unchanged except for two
service defect repairs found while building against them (D93, D94).

### Added

- **Frontend foundation (v0.6 M26).** The `frontend/` Next.js (App Router) scaffold — the faithful
  presentation layer over `/v1` (Part 7), carrying **no scientific logic**. React 18 + TypeScript +
  Tailwind, with the framework/tooling picks recorded as decisions (Next.js 15 pinned, D90; Vitest +
  Testing Library, D91; Playwright, D92). A **typed API client generated from the committed
  `docs/openapi.json`** (`npm run gen:api`, no hand-written endpoint types) with TanStack Query
  wiring: report queries cached immutable, job polling as a `?wait=5` long-poll; server state is the
  state (no global client store). The **loss-communication palette** (Part 7 §4) as `--cb-*` CSS
  custom properties defined once, and an icon set (✓ ✗ ○ ◆ ⚠ ✕ –) that always pairs glyph + text
  label — color is never the sole carrier. The **plain-language mapping table** (Part 7 §3.3) as one
  exported constant, with a **coverage lint**: `python -m backend.vocabulary` exports the engine's
  scenario codes and canonical field paths to a drift-guarded `docs/vocabulary.json`, and a Vitest
  test fails if any lacks a mapping entry — a future plugin scenario surfaces as a lint failure, not
  a raw code on screen. Compose gains a hot-reload `frontend` service behind a same-origin `/v1`
  proxy; CI gains eslint + tsc + Vitest lanes.
- **Report rendering components (v0.6 M27).** The design-critical core, fixture-first against the
  spec's own worked reports. The loss-language primitives — presence/outcome row and summary count
  chips, with the affirmative empty state ("0 fields removed" as a green ✓ chip, never an unlabeled
  blank). The five-section **Conversion Report panel**: Preserved; Removed with each `reason`
  rendered **verbatim**, never paraphrased; **Supplied and Assumptions adjacent in the shared ◆
  violet at prominence equal to Removed** (fabricated data is a third thing — not preserved, not
  loss); Warnings with `code` badges. The **Validation Report panel**: one row per check in catalog
  order, `skipped` shown with its `skip_reason` in plain sight, measured values and applied
  tolerances behind per-row disclosure. **Refusal rendering**: a refusal heads the same report
  structure as a first-class outcome, with unresolved scenarios in plain language. And the one
  **error-envelope component** every failure renders through — `code` verbatim, `request_id`
  always shown. Row counts are asserted against the fixture arrays, so a silently dropped row
  fails the suite.
- **Upload → inspect flow (v0.6 M28).** The landing page leads with the Conversion Report concept
  and teaches the ✓/✗/◆/⚠ vocabulary before the first upload. The upload page shows the instance's
  limits inline *before* failure is possible and reports **real** transfer progress (XHR upload
  events — `fetch` cannot report them, and invented progress is banned). The inspection page
  renders the Discovery Report in four regions: file header with sniff confidence and a "Not the
  right format?" `format_override` re-inspection; structure summary; the contents inventory drawing
  the load-bearing distinction between **absent-but-expressible** (○ "your file has none") and
  **absent-and-inexpressible** (✗ muted, "this format cannot hold it"); parse warnings in an amber
  band **above** the inventory. The target picker overlays a client-computed **pre-flight preview**
  — will carry / will drop / will need recovery — as pure set intersection over two
  server-provided structures (presence × write capability), unit-tested against capability
  fixtures, including the undeclared-container-defaults-to-NONE case a naive intersection gets
  wrong. The engine's draft report remains the authority.
- **Convert → record → download flow (v0.6 M29).** The live job page renders **only** the
  long-polled envelope: phase + elapsed time with **no fake progress bars** (the one bar shown is
  driven by real `frames_processed / frames_total` counts), Cancel in every non-terminal state with
  best-effort semantics stated, and honest terminal cards — `failed` (the envelope, verbatim),
  `expired` (**refused because no recovery choice was made — never worded as if a default was
  applied**), `cancelled` (no report exists, and the card says exactly that). The
  `awaiting_recovery` pause renders as the v0.6-honest placeholder: unresolved scenarios in plain
  language, the `expires_at` deadline stated as refusal-not-default, every engine-computed option
  with its parameters, and the API/CLI route to resume today. The conversion record page is the
  citable outcome: a quantitative, never-celebratory header; the **download panel below the loss
  summary by layout law**; both reports side-by-side (stacked on mobile); re-validation (appends,
  never replaces); and the provenance strip — sha256 prefix, timestamps, mode, tolerance profile,
  report IDs.
- **End-to-end journeys against the compose stack (v0.6 M30-S1).** A Playwright suite that drives
  the Web UI in a real browser against the live Tier-1 stack (D92). The full happy path — landing →
  upload → inspect → convert → record → download — for a deliberately lossy pair (extended XYZ →
  plain XYZ), asserting the record's loss summary renders **above** the download control by rendered
  geometry, not just DOM order. The honest negative states: `UNKNOWN_FORMAT` (a Word document the
  sniffer refuses), `FILE_TOO_LARGE` (the real backend size gate, exercised with a small
  `XTALATE_MAX_UPLOAD_BYTES` so the file stays kilobyte-scale), the `awaiting_recovery` pause and a
  `cancelled` job (seeded over the API, since the v0.6 convert button does not ask for interactive
  recovery yet), and expired output (the reports-outlive-bytes record). The compose `frontend`
  service gains a readiness healthcheck so `up --wait` blocks until the UI serves, and a `main.yml`
  `e2e` lane gates the image push alongside the compose-integration loop. Seam choices recorded as
  D95.
- **Accessibility, responsive pass, and the release story (v0.6 M30-S2).** The spec's own stopping
  bar (Part 7 §4–§5), executed: automated **WCAG 2.1 A/AA** checks via an axe-core scan (no new
  dependency) of the landing and record pages in a real browser; a **keyboard-traversal** e2e proving
  the conversion is reachable and startable without a mouse; a **responsive** e2e pinning the report
  panels stacked on a phone and side by side on desktop, with no page scrolling sideways (inventory
  table included); and a dependency-free token-**contrast** unit test. The README gains the Web UI
  story with a worked-example record screenshot and a scope statement naming every v0.6 interim (the
  recovery placeholder, the raw ack-gate envelope, and the absent formats/history/docs pages — all
  v0.7). Icons always pair a glyph with a text label, verified per kind; color is never the sole
  carrier.

### Fixed

- **Loss-palette contrast and a harmful dark-mode override (v0.6 M30-S2, D96).** The M30
  accessibility pass found `--cb-fail` text on its own tint at 4.41:1 — just under WCAG AA — and
  darkened it to `#d42020` (clears AA on every surface it renders on). It also **removed the
  `prefers-color-scheme: dark` token block**: the v0.6 UI renders a single light surface (the body is
  `bg-white`, no component carries `dark:` variants), so lightening the foregrounds while the panels
  stayed white *lowered* contrast to ~1.7–2.8:1 rather than raising it. A dependency-free
  `globals.contrast.test.ts` now guards every foreground/tint pair, so a palette edit that drops any
  below AA fails CI. A real dark theme is deferred.
- **A custom tolerance table was unusable on `POST /v1/convert` (D93).** `options.tolerance_profile`
  accepts a named profile or a whole custom tolerance table (Part 5 §4.4), but the convert worker
  passed the value straight through to the engine, which only takes a *name* — so the table form
  ended as a `failed` job with a bare `INTERNAL_ERROR`. Both job runners now resolve the field
  through one shared resolver, and an unknown profile name or a malformed table is refused at submit
  as `400 MALFORMED_REQUEST` carrying the library's own reason, before a job exists. Related: a
  request-validation failure raised by a custom validator carries a non-JSON exception object in its
  error list, which turned any such client mistake into a `500`; the handler now encodes the list, so
  every validation failure leaves inside the standard envelope.
- **The source digest is recorded on the HTTP convert path (D94).** The upload endpoint computes a
  sha256 over the received bytes and stores it, but the convert worker never passed it to the engine,
  so every Conversion Report served by the service carried `source.sha256: null` — a conversion that
  named a *filename* rather than the bytes it consumed. Provenance is part of the Canonical Model
  (Part 2 §3.7) and the digest is the field that makes a record citable, so a gap here was a
  transparency gap, not a cosmetic one: the CLI path recorded it and the service did not. The worker
  now passes the stored digest on both the final report and the pre-flight draft a paused job
  displays, and a resumed conversion records the same value.

### Fixed — the v0.6 architectural review

Folded into 0.6.0 before the tag (the review-inside-the-version rule, `docs/private/DECISIONS.md`
D64); see D97–D99 and MASTER_SPEC Revisions 1.24–1.25.

- **`413 FILE_TOO_LARGE` keeps its contract and its promise (D97).** The envelope's details now
  carry the documented `limit_bytes` (was a drifted `max_upload_bytes`) plus `self_hosting_url`,
  and the upload page renders the funnel: the cap is the instance's posture, not the tool's, with a
  link to the CLI/self-hosting path where no limit exists. `received_bytes` was withdrawn from the
  spec's table — the stream is aborted at the gate, so the server never learns the total, and
  reporting one would be an invention.
- **The landing page describes the running instance, not the build machine (D98).** `/` was
  statically prerendered, freezing the build-time capability/limit fetch (nulls, in CI) into the
  page; it is now rendered per-request, per the rule that only the API origin is fixed at build
  time.
- **A cancelled inspection is an honest error, not an eternal spinner (D98).** The inspect flow
  handled `completed`/`failed` and spun forever on any other terminal state; `cancelled` (and any
  future terminal state) now renders a named client-side envelope.
- **The limits line shows both halves (D98).** The drop zone stated the size ceiling but not the
  retention windows the spec's own example line includes; uploads/outputs retention now renders
  inline before any failure is possible.
- **The one scenario code built for the unforeseen joined the vocabulary (D98).** The engine's
  generic `missing_required_field` fallback — precisely what a plugin format's unusual required
  field surfaces — was invisible to the mapping-coverage lint and unlabeled in the UI; it is now
  exported in `docs/vocabulary.json` and mapped to plain language.
- **A supplied row cannot vanish through the assumption join (D98).** The Conversion Report panel
  grouped supplied fields under their authorizing assumption; an entry whose `from_assumption`
  matched nothing was silently dropped — the exact class of omission the panel exists to prevent.
  Orphans now render under an explicit "recorded without a matching assumption" row, and warning
  rows no longer share React keys.
- **CI proves the production build (D99).** No lane ran `next build` (the e2e stack drives the dev
  server), so prerender-only failures — including the landing-page static bake above — could ship
  unseen. The frontend lane now builds for production on every PR.
- **The record caught up (D99).** v0.6 had shipped without its MASTER_SPEC revision entry
  (backfilled as Revision 1.24, the same class of miss as the v0.5 review's D88/D89 backfill);
  `CITATION.cff` had been stale at 0.4.0 through two releases and now carries 0.6.0 with a release
  date; the 0.5.0 notes' claim that *accounts* arrive in v0.6 is corrected (no ladder version
  ships accounts — they remain hosted-instance work behind `404 NOT_ENABLED`); and the changelog's
  own link references now include 0.5.0 and 0.6.0.

### Notes

- The v0.6 interims are named, not hidden: interactive recovery renders as an honest placeholder
  (decision cards are v0.7); a failed-validation download surfaces the raw
  `409 VALIDATION_ACK_REQUIRED` envelope before the acknowledged retry; there are no
  formats-explorer, history, or docs pages yet (all v0.7). The UI ships as the compose `frontend`
  service (dev server behind a same-origin proxy); the static/edge production deployment of Part 9
  is hosted-instance work, with `next build` now proven in CI.
- The canonical schema version is unchanged at `0.1.0`; the `/v1` REST contract is **not** frozen
  until v1.0.
- Publishing (the git tag, the PyPI upload, and the GHCR release images) remains the maintainer's
  manual release step.

## [0.5.0] — 2026-07-23

v0.5 — **"Service."** The whole engine, unchanged, now speaks HTTP. A FastAPI application exposes
`inspect` / `convert` / `validate` under `/v1` as async jobs (submit → poll `GET /v1/jobs/{id}` →
retrieve), backed by a persistence layer (PostgreSQL + S3-compatible object storage in Tier 1;
SQLite + filesystem in Tier 0) and an RQ worker. The API contains **no scientific logic** — an
import-linter contract enforces the direction — and every response embeds the pydantic report models
**verbatim**, no parallel DTOs. The two rules the product turns on are named tests a future refactor
cannot delete quietly: a **refused conversion is a completed HTTP-200 job**, never a 4xx; and an
interactive recovery pause **expires to a refusal, never a silently-applied default**. The library
and CLI are byte-for-byte unchanged.

### Added

- **Backend skeleton + persistence adapters (M21).** The FastAPI app factory, the request-id
  middleware, the single error-envelope path (`{error: {code, message, details, request_id,
  documentation_url}}`), and the backend-agnostic repository over four tables (uploads, jobs,
  conversions, reports). Two interchangeable backends per interface — SQLite/filesystem (Tier 0) and
  PostgreSQL/MinIO (Tier 1) — chosen by configuration alone and proven by an adapter parity suite.
- **Async job model + state machine (M22).** The full lifecycle `queued → running →
  completed | failed | cancelled`, with a transition-table module tested over every legal and
  illegal edge; idempotent `inspect`; and a crashed worker mid-job resolving to `failed` with a
  structured envelope, never a stuck `running` row.
- **Interactive recovery + cancellation (M23).** `allow_recovery` pauses a convert to
  `awaiting_recovery` carrying the pre-flight draft report and the **computed** option lists;
  `POST /v1/jobs/{id}/recovery` validates each choice against exactly the offered options and
  resumes (a partial resume pauses again); an unattended pause **expires to a refused conversion**.
  Cancellation is legal from every non-terminal state and writes no report.
- **Files, downloads, lifecycle, limits (M24).** Bounded streaming upload with a `413` size gate;
  downloads streamed through the API (never a presigned URL) behind the failed-validation
  acknowledgment gate, `410` once the output bytes expire; a paginated conversion history; and
  **reports outlive bytes** — input and output expire on independent per-prefix lifecycle windows
  while `GET /v1/conversions/{id}` still serves both reports. Rate limiting (`429` + `Retry-After`),
  a concurrent-job cap, and optional static-API-key auth.
- **OpenAPI contract artifact (M25).** The `/v1` schema is generated deterministically
  (`python -m backend.openapi`) and committed as `docs/openapi.json`; a drift-guard test regenerates
  and diffs it, starting the paper trail the v1.0 freeze will check against. `info.version` is pinned
  to the source `__version__` so the artifact is a function of the source, not of stale editable
  metadata.
- **Recovery feedback aggregation (M25; Part 5 §7).** `(scenario, choice, parameters) → validation
  status` aggregated over persisted rows (`backend.jobs.feedback`) — **read-only and metadata-only**
  (no file contents, no report bodies), realized as a Python aggregation rather than a SQL view to
  keep SQLite/PostgreSQL parity. Logging only: no default ever changes because of these statistics
  (P4 is untouchable by construction), and surfacing is deferred to the Web UI.
- **Tier 1 compose stack finalized (M25).** `docker compose up --wait` yields the full upload →
  inspect → convert (pause/resume) → validate → download loop locally, expiry included, with a
  backend **readiness** healthcheck so the worker and CI wait for migrations rather than a
  merely-started process.
- **CI (M25).** The backend suite runs in the per-PR `ci.yml` gate; a new `main.yml` spins the real
  compose stack and drives the worked example over HTTP end to end (`tests/integration`, marker
  `integration`, skipped unless `XTALATE_LIVE_BASE_URL` is set), then builds and pushes the single
  service image (API + worker share it) to GHCR tagged `main-<sha>`.
- **Docs.** `docs/API.md` gains a Service (HTTP API) section with a full `curl` walkthrough; the
  README adds the service story and an HTTP quickstart (the library/CLI story unchanged);
  `.env.example` documents every setting.

### Fixed — the v0.5 architectural review

Folded into 0.5.0 before the tag (the review-inside-the-version rule, `docs/private/DECISIONS.md`
D64); see D85–D89 and MASTER_SPEC Revision 1.23.

- **`upload_reference` recovery works over HTTP (D86).** The pause advertised a `reference` file_id,
  but the worker handed that string to the Recovery Engine, which needs a *parsed* structure (the
  CLI parses `file=PATH` and injects it; the service did not) — so every `upload_reference` choice
  failed. The worker now resolves a reference file_id into a parsed canonical object before the
  parse/convert consume it; an unknown/expired/unparseable reference is `INVALID_RECOVERY_CHOICE`.
- **A cancel racing a `running` job no longer leaves contradictory artifacts (D86).** Under the RQ
  worker a cancel could land while a conversion was mid-flight; the worker had already persisted the
  conversion, its reports, and output bytes, then crashed on the illegal `cancelled → completed`
  edge — violating "a cancelled conversion produces no output and no Conversion Report." The runner
  now detects the lost race at its completion boundary and discards what the run persisted.
- **`/v1/capabilities*` and `/v1/limits` are public (D85).** They were auth-gated, but the spec makes
  the Capability Matrix public and `/v1/limits` unauthenticated (a pipeline pre-checks them before it
  authenticates); they are now rate-limited but never require a static key.
- **Error codes align to the Part 6 §6 table (D85).** The request-validation envelope is
  `MALFORMED_REQUEST` (was `INVALID_REQUEST`); the capabilities 404 is `FORMAT_NOT_FOUND` (was
  `UNKNOWN_FORMAT`, a 422 sniff-failure code). The `LimitsResponse`/§5 rate+retention surface is
  reconciled in the spec to the single per-minute limit and two retention windows that shipped.
- **Internal soundness (D87).** Removed a state-machine-bypassing `Repository.set_job_state`; moved
  the output-name helper out of the worker; made the upload handler a threadpool `def` (it ran
  blocking I/O on the event loop); made the in-memory rate limiter sweep stale buckets so its bounded
  memory is real.
- **D-log backfill (D88, D89).** The review found M24 and M25 had shipped with no decision-log entry
  (the log jumped from D84 to the review); their decisions are now recorded — D88 for the M24
  bytes/records surface, D89 for the M25 hardening/OpenAPI/feedback/CI choices.

### Notes

- The v0.5 service runs in **anonymous mode** only — optional static API keys, no user accounts.
  Authorization is instance-level, never resource-level: a resource is reachable by anyone holding
  its unguessable id, and the account endpoints answer `404 NOT_ENABLED`. The Web UI is v0.6;
  accounts remain hosted-instance work behind `404 NOT_ENABLED`.
- The canonical schema version is unchanged at `0.1.0`; the `/v1` REST contract is **not** frozen
  until v1.0 (pre-1.0 minors may break).
- Publishing (the git tag, the PyPI upload, and the GHCR release images) remains the maintainer's
  manual release step.

## [0.4.0] — 2026-07-21

v0.4 — **"Phase 1 Complete."** CIF, the seventh and last Phase-1 format, lands read and write:
cell parameters, symmetry expansion from the operations a file declares, occupancy and formal
charges, and an exporter that writes every atom explicitly under an identity symmetry loop. With it the format set the roadmap called Phase 1 is closed, and
the claim that adding a format is O(1) in the existing formats has now been paid three times.

The version ends where a CIF parser has to end — against real files. A corpus of Crystallography
Open Database entries, vendored verbatim and governed like the golden one, found two reporting
defects that seven milestones of synthetic fixtures had not.

### Added

- **CIF core parser — M17 (`docs/private/DECISIONS.md` D65, D66).** The seventh and last Phase-1
  format begins landing, read side only (the exporter is M19). This version reads **full-cell**
  files: `P 1`, or a file whose symmetry loop holds nothing but the identity. Covered: multi-block
  files (the first `data_` block is the structure, every further block is **named** in a warning —
  blocks are independent structures, not frames); cell *parameters* → lattice vectors in the
  standard orientation, with fractional → Cartesian at the parser boundary and
  `original_coordinate_system = "fractional"` recorded; `_atom_site` loops with type-symbol
  laundering (`Fe3+` → `Fe`, raw symbol preserved per-atom for M19); format-defined `pbc=(T,T,T)`
  as a `parse_notes` entry, never assumed; legacy `_symmetry_*` and modern `_space_group_*` tag
  spellings both recognised; bare `?`/`.` read as **absence** rather than as values (**P3**);
  standard uncertainties (`5.4310(2)`) read as the value; and every unmapped `_atom_site` column
  (occupancy above all) and block tag carried verbatim under `cif:` keys, never dropped.
- **The CIF reader is built as four replaceable stages (D65)** — lexer → document → validator →
  builder — the first parser shipped as a package rather than a module. The stage-2 document type
  is deliberately shaped like `gemmi.cif`'s `Document`/`Block` API so a future gemmi-backed reader
  replaces stages 1–2 without touching the validation rules, the `ParseError` contract, or the
  builder. Two new `import-linter` contracts make the ordering and the "syntax stages know nothing
  of the Canonical Model" rule machine-checked rather than conventional.
- **A CIF needing symmetry expansion is refused, never read as a partial structure (D66).** A file
  declaring a non-`P 1` symbol with **no** operation loop raises `CIF_UNEXPANDABLE_SYMMETRY` —
  permanently, because supplying the operations from space-group tables would be data the file
  never declared (**P4**); expansion-from-symbol belongs to a future `missing_symmetry_operations`
  Recovery Workflow. A file that *does* declare its operations is expanded (see below). The refusal
  exists so a conversion never silently yields a fraction of the atoms — wrong stoichiometry
  behind a plausible-looking output file.
- **Symmetry expansion applies the operations a CIF declares (M18, D67).** Operation strings are
  parsed into exact affine maps over `Fraction`, never floats, so a translation written `1/3` is a
  third; an operation that cannot be read exactly — or whose rotation is not crystallographic
  (determinant ≠ ±1), or a loop omitting the identity — is a `ParseError`, never a silently
  skipped operation. Sites on a symmetry element are merged within **0.05 Å**, judged as a
  minimum-image *physical* distance rather than a fractional tolerance, and merging is scoped to
  one site's orbit so partially-occupied sites sharing a position are never collapsed. Coordinates
  the expansion *generates* are wrapped into the unit cell; coordinates the file *declared* are
  carried exactly as spelled. `parse_notes` records the operation count, the per-site
  multiplicities and the merge count — so `sites × operations − merged = atoms` is checkable from
  the report — and the declared operation strings are carried verbatim in
  `simulation.extra["cif:symmetry_operations"]`. The expansion is anchored on structures whose
  answers are published independently of this code: **NaCl** (`F m -3 m`, 2 sites and the full
  192-operation group expanding to the 8-atom conventional cell, Z = 4) and **rutile TiO₂**
  (`P 4_2/m n m`, 16 operations, Ti on a multiplicity-2 site and O on a multiplicity-4 site
  giving 6 atoms, Z = 2), alongside the existing `P 1` case whose expansion is the identity.
- **Scientific invariants run over the expanded structures (`tests/_invariants.py`, Part 8 §1.3).**
  Stoichiometry is asserted as the published formula-unit count Z; cell volume is cross-checked
  between the constructed lattice vectors and the source's own cell parameters (two independent
  derivations, so a transposed construction cannot satisfy both); and the minimum interatomic
  distance is checked against each structure's known nearest-neighbour contact, which is the
  assertion a special-position merge that failed to fire cannot survive. A deliberately truncated
  operation list is kept as a test that these have teeth — and it demonstrates why the assertion
  is Z rather than a formula, since the truncated cell is still exactly TiO₂ by element *ratio*
  while holding half the atoms the crystal has.
- **Occupancy under its spec-named key, and declared formal charges (M19).** `_atom_site_occupancy`
  is read into `user_metadata.custom_per_atom["cif:occupancy"]`, and a file holding any site below
  full occupancy says so in `parse_notes` — an occupancy the Canonical Model has no first-class
  field for is still a physical claim, not an annotation. Unknown occupancy (`?`/`.`) counts as
  partial: silence is not a claim of full occupancy (**P4**). Formal charges are read into
  `electronic.charges` from the `_atom_type_oxidation_number` loop, joined to sites by
  `_atom_site_type_symbol` — the type symbol is the *join key*, not the source, so a `Fe3+`
  spelling alone does not populate the field. The raw symbol stays carried per-atom either way, so
  the laundering that makes `Fe3+` an `Fe` atom loses nothing.
- **Partial occupancy is warned about in the Conversion Report, for every target (M19).** Dropping
  an occupancy column is not an ordinary annotation loss: a site written without an occupancy reads
  as *fully occupied*, so the output asserts a structure the source never described. The `removed`
  entry says the column was not carried; it does not say the physical claim changed — now both are
  reported (**P5**). The gate is a capability declaration rather than a format list: a target
  suppresses the warning by **naming** `cif:occupancy` in `writable_custom_keys`. A generic
  per-atom passthrough does not qualify, since it carries the numbers as an unlabelled column
  nothing downstream reads as occupancy.
- **CIF exporter — the write side, in `P 1` with every atom explicit (M19, D68).** Cell parameters
  from the canonical lattice vectors, `_atom_site` rows in fractional coordinates, and the block
  tags the parser carried through written back to the tags they came from. `max_frames = 1`, so a
  trajectory reaches it only after the Conversion Engine has recorded the reduction as an
  Assumption. The Canonical Object holds the *expanded* cell (D67), so the only symmetry true of
  the coordinates being written is the identity, and the file states exactly that: a one-entry
  symop loop and **no space-group symbol at all**. A source `cell.space_group` is declared `NONE`
  and reported `removed`. Writing `P 1` alongside the loop was tried and rejected — re-parsing
  recovered a value the report had called absent, and a symbol Xtalate supplies makes the output
  assert what no input stated. CIF is also the first target to *represent* occupancy, so the
  warning above is suppressed for CIF targets with no edit to the pre-flight diff (**P6**).
- **CIF is enrolled in the round-trip matrix, and the export side is externally anchored (M19).**
  The `P 1` hexagonal case joins the golden sources — the one fixture whose native coordinates are
  fractional against a non-orthogonal cell (γ = 120°), so every hop out of it exercises the
  fractional → Cartesian boundary against a lattice where a sign or transpose error cannot hide.
  The exported files are checked against the same published numbers the parse side uses: rock salt
  must come back as 8 atoms, Z = 4, nearest Na–Cl at 2.8201 Å. The CIF identity round-trip is
  deliberately lossy by exactly one field (the space-group symbol, per D68), and that set is
  **derived from the Capability Matrix** rather than hand-listed, so a future change that dropped
  something else — or stopped declaring the drop — fails.

- **A real-world corpus, governed like the golden one but expected differently (M20, D70).**
  Crystallography Open Database entries (CC0) are vendored verbatim under `tests/wild/`, a second
  corpus root sharing `tests/golden/`'s governance module — same manifest schema, same `sha256`
  tripwire, same *no manifest, no license, no merge* rule, one generated `ATTRIBUTIONS.md` across
  both. What differs is the expectation, because a golden expectation is *hand-verified* and
  nobody can attest to 192 expanded coordinates. A wild case instead declares the **exact** set of
  `ParseIssue` codes the file must produce — equality, so a code that appears untriaged and a code
  that silently stops appearing both fail — and its stoichiometry is checked against
  `_chemical_formula_sum` × `_cell_formula_units_Z` read straight from the source text with a
  regex that shares no code with the parser under test. The file is its own oracle: a symmetry bug
  that produces the wrong atom count is caught by contradicting the very file that produced it,
  with nobody having to know the right answer in advance. Skipping that check requires naming a
  reason from a fixed vocabulary *and* arguing it in prose, and the suite checks the skip against
  the file. Ten entries span the axes M20 named — legacy `_symmetry_*` spelling, mixed-case tags,
  `?`/`.` markers, uncertainty parentheses, occupancy < 1, oxidation-state symbols — several
  carrying more than one, as real files do. Multi-block is not among them and could not be: COD
  serves one structure per file, and ~60 entries sampled across its numbering space held no second
  `data_` block. That is recorded in the corpus rather than left to look like an oversight.

### Fixed

- **The occupancy warning carried two claims that are true of different files (M20, D71).**
  `CIF_OCCUPANCY_NOT_MODELLED` fired whenever `_atom_site_occupancy` was present — correct, since
  the column is an unmodelled schema gap whatever its values — while its message claimed the file
  "states partial site occupancy", which was false for most files it fired on. COD writes that
  column on nearly every entry, so the warning was on track to fire almost universally while
  saying something untrue almost as often, which trains a reader to skim past the file where
  occupancy really is partial. The trigger is unchanged (suppressing it would trade a misleading
  warning for a silent loss, the worse failure under **P5**); the wording now states only what is
  true of a carried column, and the disorder claim moves to a new **`CIF_PARTIAL_OCCUPANCY`**,
  raised only when some site's occupancy is not 1 — with unknown (`?`/`.`) counting as not-1,
  since silence is not a statement of fullness (**P4**). The predicate deciding that moved to
  `schema/paths.py` beside the key it interprets, because the parser cannot import the pre-flight
  layer that owned it and a second definition of "full" would be free to drift.
- **Precision loss on cell parameters was reported nowhere (M20, D71).** A parenthesized standard
  uncertainty (`4.217(1)`) is read as its value and its precision digits discarded, and
  `parse_notes` said so — but only for coordinates, because the note was emitted from the
  coordinate reader alone. Real refinement is the other way round: a lattice constant essentially
  always carries an esd while an atom on a special position is written as an exact `0.` or `0.5`,
  so the note covered the rare case and missed the universal one, silently, for three milestones.
  `validate_cell` now returns the cell tags that carried an uncertainty and the builder folds them
  into the same note. A synthetic fixture could not have found this — a fixture author
  demonstrating uncertainty parentheses puts them on a coordinate, and the golden corpus did.
- **The package version was declared three times and nothing compared them (M20).** `pyproject.toml`
  names the version the artifact carries, `xtalate.__version__` is what the code reports, and a
  smoke test pinned a third copy as a literal — so a release bump edited two lines in one file and
  the suite stayed green while the two real declarations disagreed. This is not only a metadata
  nit: `__version__` is stamped into `provenance.history[].tool_version` on every object Xtalate
  produces, so the drift would attribute every converted file to the wrong tool version. The
  literal is replaced by a check that `__version__` equals the version in `pyproject.toml`, read
  from the file rather than from installed metadata (which goes stale in an editable checkout —
  it reported a third number again during this fix).
- **A stale claim in the occupancy note, caught in passing (M20, D71).** It ended "No Phase 1
  export target can represent it", true when M19 wrote it and false once M19's own CIF exporter
  declared `cif:occupancy` writable. Nothing tested the sentence: prose inside a note is pinned
  byte-exact by the golden expectations, which catches *changes* to it and never its *truth*.
- **extXYZ and ASE `.traj` over-declared what they can write to `user_metadata.custom_per_atom`,
  and a format may now declare its writable custom keys as a *name pattern* (D69).** Enrolling CIF
  in the round-trip matrix made it the first golden source carrying per-atom carry-through columns,
  which surfaced two latent over-declarations no previous format combination could reach.
  - **extXYZ was producing unparseable output, not merely lossy output.** The `Properties=` grammar
    separates its fields with `:`, so a format-scoped key such as `cif:occupancy` was written as
    `...:cif:occupancy:R:1` and the resulting file did not parse at all — while the Conversion
    Report claimed the column preserved. The container is now `PARTIAL`, and the writable set is
    declared as the pattern `extxyz:<name>`: extXYZ writes arbitrary columns, so the set cannot be
    enumerated, but its parser re-prefixes every column it reads, making `extxyz:<name>` exactly
    the set that survives write → read under its own name. Keys outside it are reported `removed`
    in pre-flight, and the exporter guards the same pattern for direct (non-engine) calls.
  - **ASE `.traj` persists no custom per-atom array under any name**, so it gets no pattern — the
    container is declared `NONE`, reported `removed`, and no longer set on the `Atoms` object at
    all, so the code says the same thing the capability does. Per-frame metadata (`atoms.info`) is
    unaffected.
  - **New capability field `writable_custom_key_pattern`** (`{container_path: regex}`), applied by
    the pre-flight in the same place and the same way as `writable_custom_keys`. A container
    declares a list or a pattern, never both; a pattern that does not compile, or that competes
    with a list, is rejected when the plugin *registers* rather than on some later user's
    conversion. The Capability Matrix stays static, inspectable data — consulting the exporter at
    pre-flight time was considered and rejected on exactly that ground.

### Changed

- **Documentation: architectural-review changelog attributions corrected to match each release's
  tag and published artifact, and the versioning policy recorded (`docs/private/DECISIONS.md` D64).** Each
  version's post-release architectural review is folded into that version before tagging, not
  deferred to the next. The post-`0.2.0` review (D53–D55, golden-corpus governance hardening, the
  velocity-bearing corpus case, and internal de-duplication) now sits under **[0.2.0]** — the tag
  and PyPI artifact that actually contain it — and the post-`0.3.0` review (D62–D63, the XDATCAR
  Cartesian-scale fix, and the CLI plugin-error surfaces) under **[0.3.0]**. No code changes; the
  released `0.2.0` / `0.3.0` artifacts are unaffected. (v0.1 predates the policy — its review first
  shipped in the `0.2.0` artifact.)

### Fixed — the v0.4 architectural review

Per the versioning policy (`docs/private/DECISIONS.md` D64) a version's own post-release review
ships **inside** it, so these land in `0.4.0` rather than a later release. The CI gates were green
throughout; none of the below is a gate failure, which is the point of running the review against
real files and the release checklist rather than against the suite.

- **A written CIF no longer re-asserts the space group it deliberately withheld
  (`docs/private/DECISIONS.md` D72).** D68 suppresses the Hermann-Mauguin and Hall symbols so the
  output cannot claim a setting its expanded coordinates no longer encode — and
  `_space_group_IT_number` reached the file anyway, through `simulation.extra` carry-through. IT
  number 225 *is* `Fm-3m`: every CIF written from a symmetric source carried a 192-operation group
  above an already-expanded atom list declaring only the identity, and a standards-compliant reader
  honouring it expands a second time and gets four times the atoms. Worse, the Conversion Report
  said `cell.space_group` had been *removed*, so the report was false rather than merely
  incomplete. The hold-back is now over space-group **identification** — the IT number and any
  database's own symbol spelling (COD writes `_cod_original_sg_symbol_H-M`) — while a tag naming
  only the crystal system is kept, because that stays true of the written cell.
- **CIF → CIF is idempotent again for hexagonal, trigonal and rhombohedral cells (D73).** The
  parser's exact-angle table (M17) had no inverse on the write side, so a `120.0` cell came back
  `120.00000000000001`, missed the table on the next read, and reintroduced exactly the spurious
  tilt the table exists to prevent.
- **Non-finite numerics stay inside the parse-error contract (Part 3 §5).** `float()` accepts
  `"nan"`, and NaN then defeats every ordinary range guard downstream, so the failure surfaced two
  stages later as an uncaught `pydantic.ValidationError` — a stack trace and exit 1 where a
  structured parse error exits 4.
- **Two readable files are no longer refused with a misleading cause (D74).** A leading
  `data_global` block — standard in CCDC/CSD depositions — made the reader take the first block and
  refuse with `CIF_MISSING_CELL`, naming a missing cell parameter that sits three lines further
  down; the structure block is now the first one carrying an `_atom_site` loop. And unquoted
  symmetry operations containing spaces hard-failed, because the ragged-loop guard is vacuous for a
  single-column loop (`len(values) % 1` is zero for any count); they are now rejoined, but only
  where every value becomes a complete triplet, so a genuinely malformed operation still reports
  itself rather than being mangled into its neighbour.
- **The exporter writes what it holds.** A literal quoted `'?'` was re-emitted bare — which is
  CIF's *unknown* marker, so a value the source stated became an absence. And the per-column
  fallbacks used `or`, which tests truthiness: an all-`None` column is a non-empty list, so a
  source whose `_atom_site_type_symbol` was `?` on every row had every atom written `?` while
  `atoms.symbols` held good elements. Both fallbacks are now per atom.
- **A block name the CIF grammar cannot spell is refused, not silently truncated (D75).**
  `cif:data_block_name` is declared writable, so the pre-flight reported it *preserved* — while the
  writer truncated at the first space. A D69 over-declaration drops a value; this substituted a
  different one and still called it preserved. An absent name still synthesizes `xtalate`.
- **CIF's `parser_version` no longer drifts from every other format's (D75).** It passed a class
  attribute hardcoded `"0.4.0"`, which equalled the package version and so read correctly while
  meaning something different; at `0.5.0` every other format would have moved and CIF alone would
  have gone on claiming `0.4.0` in shipped provenance.
- **Lattice geometry has one home and one exact-angle table (`schema/cell.py`, D77).** The
  parameter↔vector inverse pair was split across the parser and exporter layers with no shared
  table, which is what allowed the angle defect above; `to_fractional` was separately copy-pasted
  verbatim between two exporters.
- **D24's fractional lattice-scaling claim is withdrawn (D76).** It recorded the Part 5 §4.2
  formula as "implemented but unexercised"; there is no lattice term in the code, and two
  fractional-native exporters have since landed. The branch stays unimplemented — every Phase 1
  exporter writes full round-trip precision, so no bound is ever non-zero — but the case now
  refuses rather than silently applying a tolerance roughly `|L|` times too tight. Relatedly, the
  per-path representational bound was never recorded, so offline re-thresholding had been silently
  tightening `numeric_field_fidelity` while the scalar checks re-applied theirs correctly.
- **`Ow1` reads as oxygen, and the label fallback stops inventing `X` (D78).** The site-label regex
  is greedy over two letters and a regex alternation does not backtrack, so `Ow1` — the
  conventional water-oxygen label, ubiquitous in hydrate CIFs — raised `CIF_INVALID_SYMBOL` on a
  file whose element is unambiguous. Element case normalization now lives beside the element table
  rather than only in the CIF parser. A site that genuinely resolves to the reserved `X` now warns,
  which `schema/elements.py` has required since M1 and no parser implemented.
- **CIF joins the curated PR round-trip pairs.** It was in neither curated set, so every CIF pair
  ran nightly-only and the format never appeared in the three-hop suite — the only backstop against
  a wrongly-declared capability, since the two-hop diff derives its expectation from the same
  Capability Matrix that drove the conversion. `cif↔poscar` is the pair added, because it is the
  only CIF pair whose comparable subspace contains `cell.lattice_vectors`.
- **Documentation caught up with what v0.4 shipped.** `docs/API.md` and `docs/ARCHITECTURE.md` both
  still said CIF "is not yet implemented"; the shipped package docstring still described v0.3; the
  README described the `P 1` export policy D68 had rejected; `CITATION.cff` still said `0.3.0`.
  MASTER_SPEC received the four Revision notes v0.4's own standing rule required and had not
  written (1.17–1.20, plus 1.21 for this review), which is also where footnote 11's two false
  occupancy clauses, footnote 13's blank merge threshold, and three stale capability rows were
  corrected. The §3 table's claim to be kept in sync with the declarations by a test is
  **withdrawn**: no such test exists, none can now that the document is private, and the premise
  was wrong anyway — the table describes a *format's* expressiveness, a declaration describes
  Xtalate's read and write capability, and the two are not derivable from each other.
- **User-facing report text no longer cites a document readers cannot open.** Ten capability notes,
  `lossy_notes` and parse notes named `DECISIONS.md` by bare filename; the design docs became
  private in v0.3. Docstrings keep their citations — contributors have the file.

## [0.3.0] — 2026-07-18

v0.3 — **"Trajectories at Scale."** Pipeline memory becomes **sub-linear in frames** through a
frame-chunked streaming core, and the two trajectory formats that need it land — **XDATCAR** and
the **ASE `.traj`** format — bringing the registered set to **six** of the seven Phase-1 formats
(CIF, the last, is v0.4). This release also opens the plugin surface — third-party
parsers/exporters are now discovered from Python entry points and proven against a real installed
distribution — and adds the performance-and-CI scaffolding a scaling release needs (a benchmark
corpus, a PR/nightly test-matrix split). It also folds in its own post-`0.3.0` architectural
review, per the versioning policy (`docs/DECISIONS.md` D64). Schema stays `0.1.0`; no normative
report/field shapes change.

### Added

- **Entry-point plugin discovery, proven against a real installed distribution (v0.3 M16;
  `docs/DECISIONS.md` D60–D61; `docs/MASTER_SPEC.md` Part 3 §7, Revision 1.16).** The §7.1
  mechanism, normative since Revision 1.2 but exercised only by first-party in-code registration
  through v0.2, is now implemented and end-to-end proven.
  - **Discovery in `default_registry()` (M16A, D60).** An additive third pass loads the
    `xtalate.parsers` / `xtalate.exporters` entry points (public
    `PARSER_ENTRY_POINT_GROUP` / `EXPORTER_ENTRY_POINT_GROUP` constants), each via `ep.load()()`
    (accepting a class *or* a zero-argument factory), and registers it through the **same**
    `register_parser` / `register_exporter` path — so third-party plugins get the declaration
    validation and duplicate-id guards for free. It **fails loudly**: a bad `capabilities()`
    declaration propagates `InvalidCapabilityDeclaration`; an import/construct failure or a
    wrong-kind object raises `PluginLoadError` naming the entry point; a `format_id` collision
    with a builtin is the registry's duplicate `ValueError` (builtins register first).
  - **An installable proof plugin (M16B, D61).** `tests/fixtures/xtalate_toyfmt/` is a real
    installable distribution (its own `pyproject.toml`, entry-point declarations, `py.typed`)
    implementing a trivial `toyfmt` parser + exporter through the **public SDK alone** (it imports
    nothing from `xtalate.parsers` or any internal layer). CI installs it before pytest; four
    detection-gated tests then prove `toyfmt` is discovered in `default_registry()`, queryable in
    the Capability Matrix, listed by `xtalate capabilities` (resolved from real dist-info in a
    fresh subprocess), and converts through the full pipeline (`toyfmt → xyz`, geometry preserved
    exactly). Installing it also enlarges the two-hop/round-trip matrices with `toyfmt` pairs — a
    discovered plugin proven across the whole spine, not just at registration.
  - **Contributor + spec surface (M16C).** `CONTRIBUTING.md` gains an entry-point packaging guide
    pointing at the worked example and carrying the R12 honesty clause (the SDK is not frozen
    until v1.0); the MASTER_SPEC §7.2 worked example's `import` lines are corrected to the real
    shipped modules (`xtalate.sdk` for the plugin bases *and* the `FormatCapabilities` /
    `FieldCapability` declaration model, `xtalate.schema` for the canonical types).
- **Benchmark corpus + PR/nightly test-matrix split (v0.3 M15).** The performance-and-CI
  scaffolding a scaling release needs.
  - **Benchmark harness** (`benchmarks/`): `python -m benchmarks` runs the Part 8 §4 performance
    benchmarks, each in its own subprocess for honest per-process peak RSS, **measured not gated**
    (it reports wall + RSS against a budget and exits non-zero only on a *crash*). Kept out of the
    coverage-gated pytest run.
  - **PR/nightly split** (Part 8 §2.4): a root `tests/conftest.py` registers `hypothesis`
    profiles (`pr`, default 200 examples / `nightly`, 2000) and **deselects `nightly`-marked
    items unless `XTALATE_FULL_MATRIX=1`** — no check is dropped, only deferred. The two-hop
    matrix parametrizes the full registry pair list but tags non-curated pairs `nightly`, so a new
    exporter auto-enrols in the nightly matrix (**P6**).
  - **Nightly workflow** (`.github/workflows/nightly.yml`): the full matrix, the benchmark run
    (artifacts uploaded), the extended property budget, and a non-blocking `pip-audit`
    dependency-vulnerability scan; a failure opens a tracking issue. `docs/MEMORY_CEILING.md` is
    finalized with the measured full-scale numbers.
- **ASE `.traj` format — the sixth registered format (v0.3 M14; `docs/DECISIONS.md` D58–D59).**
  Read and write for ASE's native binary trajectory. ASE `FixAtoms` constraints map to the
  canonical `Constraint(kind="fixed_atoms")`, and — honoring the absence convention — an empty
  ASE constraints list launders back to `None` rather than a present-but-empty list (D58). The
  wrapped ASE version is recorded in `provenance.parser_version` via an optional override on the
  shared `parse_record` / `build_provenance` helpers, so an ASE upgrade that changes behavior is
  attributable (D59). Two governed golden cases (a rich multi-frame relaxation anchor and a
  single-molecule laundering anchor), the identity round-trip, Capability-Matrix membership, and a
  sub-linear-in-frames streaming proof (`ase_traj → extxyz`) all land with it.
- **XDATCAR — a streaming-first trajectory format (v0.3 M13; `docs/DECISIONS.md` D57;
  `docs/MASTER_SPEC.md` Revision 1.15).** The fifth registered format and the one whose ordinary
  size (10⁴ configurations) forced chunking: a header-eager, configuration-lazy parser/exporter
  for both fixed-cell and per-frame-cell (NpT) forms (`trajectory.timestep = None`, since XDATCAR
  numbers configurations but declares no time axis). It also lands the two streaming-recovery
  halves M12 deferred: `truncate_corrupt_tail` ends a torn-write stream at the last good frame
  under an explicit `truncate` choice (recording the kept prefix as an Assumption and the dropped
  tail as an `XDATCAR_TRUNCATED` warning — never silent, never the default), and single-pass
  streaming `frame_selection` into a single-structure target (`convert_stream_select`, the
  XDATCAR→POSCAR case) produces a Conversion Report and output **byte-identical** to the
  materialized `convert`.
- **Frame-chunked (streaming) processing core (v0.3 M12; `docs/DECISIONS.md` D56,
  `docs/MEMORY_CEILING.md`).** An additive streaming surface on the plugin SDK —
  `ParserPlugin.parse_stream` / `ExporterPlugin.export_stream`, gated by `supports_streaming()`,
  with whole-file plugins adapted by a named materializing fallback (`sdk.streaming.stream_of` /
  `materialize`). A single-pass `PresenceAccumulator` reproduces `field_presence()` exactly over a
  stream; the extXYZ parser/exporter gain byte-identical streaming paths (the parser reads the file
  one frame block at a time); and `ConversionEngine.convert_stream` runs a recovery-free conversion
  with peak memory `∝ chunk size × atoms`, not frame count, producing the **identical Conversion
  Report** to the materialized `convert` (standing rule 3). Validation is chunk-aware too
  (`validation.streaming.validate_stream`): expected and re-parsed-output frames are diffed
  frame-pairwise over streams, so `convert_stream` is sub-linear end to end and its `ValidationReport`
  is byte-identical to the batch engine's. Mid-stream errors honor Part 3 §5: a `ParseError` at frame
  k propagates, the partial output is discarded, and no `ConversionResult` is returned — a half-written
  output never masquerades as a completed conversion. The milestone gate,
  `tests/streaming/test_streaming_memory.py`, proves the sub-linear-in-frames property against a
  committed deterministic generator. (The streaming `frame_selection`/`bounding_box` recovery
  interplay and the truncate-recovery half land with M13's XDATCAR, which exercises them; the seam is
  in place — see D56.)
- **`xtalate convert` now inherits the M12 sub-linear memory: eligible invocations route
  through the streaming engines (`docs/DECISIONS.md` D63; post-`0.3.0` architectural review).**
  With an `-o` file target in permissive mode and recovery presets empty (→ `convert_stream`) or
  exactly a `first`/`last`/`index` `frame_selection` (→ `convert_stream_select`), the CLI streams
  the conversion frame by frame — closing the v0.3 gap where the release's headline memory property
  was reachable only from the library API. Which path ran is not observable: output bytes and
  the Conversion Report are engine-guaranteed identical (M12 standing rule 3), pinned by CLI
  equality tests; the artifact is written via a temp file renamed on success, so a mid-stream
  parse error leaves a pre-existing `-o` file untouched. Everything else (strict mode, other
  recovery presets, non-streaming pairs, no `-o`) keeps the materialized path unchanged.
  Measured: 5 000-frame XDATCAR → extXYZ peaks at ~89 MB streamed vs ~354 MB materialized,
  byte-identical outputs.

### Changed

- **A broken installed plugin now surfaces on the CLI as a clean, attributed error (exit 1)
  instead of a raw traceback (post-`0.3.0` architectural review).** `default_registry()` runs for
  every command, so one plugin that fails to import, yields the wrong kind of object, collides on
  `format_id`, or carries a malformed declaration used to crash
  `inspect`/`convert`/`validate`/`capabilities` with an uncaught traceback. The CLI still refuses
  to run **any** command until the offending distribution is fixed or uninstalled — discovery
  never silently skips a broken plugin (Part 3 §7.1); only the failure's surface changed, not the
  fail-loud policy.
- **A discovered plugin's duplicate-`format_id` collision now raises `PluginLoadError` naming
  the offending entry point (`docs/DECISIONS.md` D62, partially revising D60).** Previously the
  registry's bare duplicate-guard `ValueError` propagated unwrapped, naming only the format —
  actionable for first-party code but not for an installed distribution. The original message is
  preserved verbatim inside the new one; `InvalidCapabilityDeclaration` still propagates unwrapped.

### Fixed

- **XDATCAR Cartesian-mode positions are now scaled by the scaling factor (§4; post-`0.3.0`
  architectural review).** The scale multiplier (including the negative-scale target-volume form)
  was folded into each frame's lattice but never applied to Cartesian coordinate rows, so a
  Cartesian XDATCAR with scale ≠ 1.0 parsed with positions off by the multiplier — while the
  emitted parse note claimed the scaling had happened (a P1 honesty violation). Direct-mode files
  were unaffected (fractional coordinates pick the scale up through the lattice product). Now
  matches the POSCAR parser's handling; covered by new Cartesian scale-2.0 and target-volume tests
  in `tests/parsers/test_xdatcar.py`.
- **The registry now enforces the id half of `InvalidCapabilityDeclaration`'s documented
  contract (`docs/DECISIONS.md` D62; post-`0.3.0` architectural review).** A plugin whose
  `capabilities()` declaration carries a different `format_id` than the plugin's own is rejected at
  registration (`InvalidCapabilityDeclaration` naming both ids) instead of silently producing a
  matrix keyed by one id whose stored declaration names another. All first-party plugins and
  `xtalate-toyfmt` already satisfied the check.

## [0.2.0] — 2026-07-15

v0.2 — **"trustworthy core complete."** The full Part 4 §3.3 recovery scenario catalog, the
POSCAR/CONTCAR velocity block with velocity/mass recovery, the cross-format round-trip matrix
with custom tolerance tables, the report-completeness property test, and the corpus-governance
and contributor surface that make outside golden-corpus contributions realistic. It also folds in
its own post-`0.2.0` architectural review (per the versioning policy, `docs/DECISIONS.md` D64):
report-semantics and JSON-tolerance correctness fixes, golden-corpus governance hardening, a
velocity-bearing corpus case, and internal de-duplication. Schema version is unchanged at `0.1.0`;
the four v0.1 formats (XYZ, extXYZ, POSCAR, CONTCAR) are the supported set. Pre-1.0, a minor bump
may still break — the plugin SDK is not frozen until v1.0 (risk R12).

### Added

- **Golden-corpus governance, contributor surface, and the v0.2 release (v0.2 M11).** The last
  milestone of the break: the governance that makes the golden corpus a corpus a stranger can
  extend without a maintainer in the loop, mechanized so it cannot silently rot.
  - **Manifest governance suite** (`tests/golden/test_corpus_governance.py`, `_governance.py`;
    `docs/MASTER_SPEC.md` Part 8 §3): every `manifest.yaml` is schema-validated (required
    fields incl. `origin.kind`, `origin.license`, `sha256`); a **missing or blank license is a
    hard CI failure** — *no manifest, no license, no merge* (§3.2). The recorded `sha256` of
    every source file is re-verified, so a silent fixture edit is impossible. CC-BY origins
    require an `attribution`, and published-dataset origins require a `source`.
  - **Schema-version sync check** (§3.3): every `expected.canonical.json` loads **through the
    migration chain** (`load_expected_through_migration_chain` — the identity today, the seam
    for real migrations when the schema versions past `0.1.0`), its embedded `schema_version`
    is cross-checked against the manifest's `canonical_schema_version`, and CI fails if any
    manifest lags more than one **major** version behind current.
  - **`tests/golden/ATTRIBUTIONS.md` regenerated from manifests and diffed in CI** (§3.2): the
    aggregate attribution file is *generated* (`python tests/golden/_governance.py`), never
    hand-edited, and the suite fails on any drift — an attribution obligation can never silently
    lapse.
  - **CI gates promoted** (Part 10 §1 deferral table, earliest v0.2): a **coverage ratchet**
    (`--cov-fail-under=91` in `pyproject.toml`, set below the measured ~92.6% branch coverage with slack — a floor
    that rises, never lowers, adding **`pytest-cov`** as a dev dependency), and the M0
    import-linter contract confirmed as a required check.
  - **`CONTRIBUTING.md`** (Part 10 §4.3): the docs-are-the-constitution rule, the non-negotiables
    (absence convention, completeness invariant, glossary), the add-a-format checklist, and the
    Tier 0 dev loop — plus the two honesty clauses (golden-corpus contributions are the invited
    path now; parser contributions are welcome-with-churn-warning until the SDK freezes at v1.0,
    risk R12).
  - **Issue + PR templates** (Part 10 §4.4–4.5, `.github/ISSUE_TEMPLATE/`,
    `.github/PULL_REQUEST_TEMPLATE.md`): the reports-are-the-bug-report intake for incorrect
    conversions and parse failures, a format-request template with a draft capability row, and a
    PR checklist including the **license-grant checkbox** for contributed files.
  - **Release:** version bumped to **0.2.0**; README "what v0.2 does / does not do" scope
    statement updated honestly (the round-trip matrix, custom tolerance tables, and recovery
    catalog now shipped). Tag + PyPI/GitHub publish remain the maintainer's manual step
    (`docs/DECISIONS.md` D52).
- **Report-completeness property test (v0.2 M10).** The single most important test in the repository
  (`docs/MASTER_SPEC.md` Part 8 §1.2), mechanically enforcing **P1** (no silent loss) and **P4** (no
  misfiled fabrication) over conversions that *have not happened yet* — the test-time generalization
  of the v0.1-M4 runtime completeness assertion.
  - **Two properties, re-derived in test code** (`tests/property/_properties.py`, deliberately not
    importing the production guard so it is an independent check — D50): **Property 1 — the
    completeness invariant** (every source-`present`/`mixed` path appears in `preserved` ∪ `removed`;
    every `supplied` entry names a source-`absent` path traced to a recorded Assumption) and
    **Property 2 — absence conformance** (every `removed` path is absent in the re-parsed output).
  - **Stage-1 generator — parametrized golden mutations** (`tests/property/_generators.py`):
    systematically nulls or populates **each optional canonical field-path** of the worked-example
    goldens (all eight schema categories reached) plus a per-frame `mixed` configuration, yielding 59
    valid Canonical Objects; `tests/property/test_report_completeness.py` drives every `(mutant,
    target)` pair through the real Conversion Engine under the `strict` profile with fixed recovery
    presets, asserting both properties on every report — including refused reports, which must still
    satisfy the completeness invariant. Every mutant re-validates through the model validators, so an
    invariant-violating mutation fails loudly at generation rather than producing a dead test.
  - **Stage-2 generator — hypothesis strategies over randomized objects** (`tests/property/
    _strategies.py`, `test_report_completeness_hypothesis.py`): randomized Canonical Objects with
    independent presence draws across all categories and **shrinking** on failure, exercising the
    field-*combinations* and multi-field `mixed` configs the one-at-a-time sweep cannot. Bounded to
    `max_examples=200` for the PR suite (Part 8 §5); v0.3's nightly workflow hosts the extended budget.
    Adds **`hypothesis`** as a **test-only** dev dependency (`docs/DECISIONS.md` D50) — the
    minimal-dependency posture governs runtime deps, which are unchanged.
  - **Independent-guard proof** (M10 done-means): feeding a tampered report — one `removed` entry
    dropped, or a `supplied` entry's Assumption removed — to the property checker is caught as silent
    loss / silent fabrication, demonstrating the property catches the class of bug the runtime
    assertion does, without the runtime assertion in the loop. A non-vacuity guard asserts the
    stage-1 lattice actually exercises both `removed` and `supplied` across its pairs.

- **Cross-format round-trip matrix suites + custom tolerance-table files (v0.2 M9).** v0.1 proved
  *identity* round-trips (`A → Canonical → A`); v0.2 adds the cross-format matrix that catches
  parser/exporter **asymmetry**, plus the deferred tolerance-file feature.
  - **Two-hop suite** (`A → Canonical → B → Canonical′`, `tests/roundtrip/test_two_hop.py`):
    parametrized over **every `(source, target)` pair enumerated from the registry**, driven through
    the real Conversion + Validation engines under the **`strict`** profile, with fabricative/
    selective gaps resolved by fixed recovery presets so Assumption recording is exercised end to end.
    The comparable subspace is **computed from the Capability Matrix at test time, never hand-listed**
    (`tests/roundtrip/_matrix.py`); reusing the Validation Engine's diff is deliberate (D49).
  - **Three-hop return** (`A → B → A`, `test_three_hop.py`): the symmetric-bug catcher over the
    curated high-risk pairs (`xyz↔extxyz`, `poscar↔extxyz`, `poscar↔contcar`), each anchored to its
    golden `expected.canonical.json` and diffed over the matrix-computed subspace by a dedicated
    comparator (`_compare.py`). Velocity round-trips (POSCAR↔extXYZ) join automatically via M8's
    capability rows — the matrix, not a hand-list, governs coverage.
  - **Registry-driven enumeration** (`test_matrix_enumeration.py`): registering a dummy in-test
    format grows the enumerated targets, sources, and pair list — and the comparable-subspace
    machinery answers for it — with zero suite edits, the mechanical guarantee behind **P6**.
  - **Custom tolerance-table files.** `--tolerance-profile FILE` now accepts a YAML/JSON table
    (`ToleranceProfile.from_mapping`) of per-quantity `{warn, fail}` overrides on the `default`
    bases; omitted quantities inherit their default. The non-configurable Part 5 §4.4 rules are
    enforced by rejection (the `k_*` multipliers and representational-bound floor are fixed; discrete
    checks admit no tolerance), with actionable errors. `xtalate convert … --tolerance-profile
    ./custom.yaml` and `xtalate validate --validation-report … --tolerance-profile ./custom.yaml`
    (offline re-threshold) both work; the profile name is embedded in the Validation Report.
  - **New dependency: PyYAML** (`[project].dependencies`) — the config language for tolerance tables
    and the golden-corpus manifests M11 governs (D48). See `docs/DECISIONS.md` D48–D49.

- **POSCAR velocity block + Maxwell–Boltzmann velocity/mass recovery (v0.2 M8).** The one deliberate
  v0.1 format deferral lands, together with the two velocity-family recovery scenarios it unlocks.
  - **POSCAR/CONTCAR Direct-mode velocities.** The velocity block is now read in both Cartesian
    (Å/fs, stored verbatim) and Direct (fractional) conventions; Direct velocities are converted to
    Cartesian Å/fs via the lattice, with a parse note, and an ambiguous mode line is read as Direct
    with a `POSCAR_AMBIGUOUS_VELOCITY_MODE` warning. Absence is preserved (`velocities = None`, never
    zero-filled). Export stays Cartesian (Direct-mode export is the M8 cut line).
  - **`missing_velocities`** resolves with `zero_init` (an explicit rest state), `maxwell_boltzmann`
    (`temperature_K`, `seed` — both recorded for reproducibility; the raw sample is emitted with no
    centre-of-mass-drift removal, `docs/DECISIONS.md` D43/D45), `upload_reference` (velocities
    borrowed from a second structure, shape-checked), and ✳`omit` (leave velocities absent — offered
    only when the target field is optional and the mode is permissive).
  - **`missing_masses`** resolves with `standard_masses` (IUPAC standard atomic weights from ASE, a
    *reported default* — D44) and `manual_input`. A `maxwell_boltzmann` draw over a source without
    masses **chains** a `missing_masses` recovery, resolving masses first and recording two
    Assumptions; for a target that cannot store masses (POSCAR) the masses are audited in `supplied`
    but not written (D47).
  - **Opt-in emission.** Velocity/mass fabrication is requested by supplying the recovery choice —
    it is never auto-triggered, since no v0.1 target *requires* these fields. The wiring lives in
    `ConversionEngine.convert` via a new `on_demand_fabricative_scenarios` helper (D46), which
    refuses incoherent requests (field already present on the source; or emission to a target that
    cannot store it) as caller errors.
  - CLI: `xtalate convert traj.extxyz --to poscar --recover missing_lattice=… --recover
    frame_selection=last --recover missing_velocities=maxwell_boltzmann,temperature_K=300,seed=42`
    produces a POSCAR with a velocity block, byte-identical on re-run. See `docs/DECISIONS.md`
    D43–D47.

- **Recovery scenario catalog completion — Slice 2 (v0.2 M7).** The remaining catalog resolvers land,
  completing M7 for the four v0.1 formats.
  - **Parse-time recovery.** `missing_species` (a VASP-4 POSCAR with atom counts but no element
    symbols) and `truncate_corrupt_tail` (a trajectory with a corrupt final frame) fire before a
    Canonical Object exists; they are resolved through a new optional `ParserPlugin.parse_recover`
    hook and a `parse_with_recovery` orchestrator that re-parses under the caller's preset and threads
    the resulting Assumption into the Conversion Report. `missing_species` supports `species_map`
    (ordered symbols, `--recover missing_species=species_map,species=H:O`) and `upload_reference`;
    `truncate_corrupt_tail` supports `truncate` (keep the valid prefix) and `abort`. A recoverable
    parse error without a preset now prints an actionable hint.
  - **`upload_reference`** is offered for `missing_lattice` (and `missing_species`): the lattice or
    symbols are borrowed from a second structure named with `--recover …=upload_reference,file=PATH`,
    behind atom-count / alignment compatibility checks.
  - **`split_all`** (`frame_selection=split_all`) writes **one output file per frame** into the
    directory named by `-o`, via a new `ConversionResult.outputs`; each file is validated and the
    per-file Validation Reports are merged into one. This closes the Slice-1 cut — `frame_selection`
    now offers `split_all` wherever it triggers.
  - New: the optional `ParserPlugin.parse_recover` SDK hook (additive), `conversion.parse_with_recovery`
    / `ParseRecovery`, and `ConversionResult.outputs`. See `docs/DECISIONS.md` D38–D40.

- **Recovery scenario catalog completion (v0.2 M7, Slice 1).** The Recovery Engine, which v0.1
  shipped resolving two scenarios preset-only, now registers and hazard-classifies the **full
  MASTER_SPEC Part 4 §3.3 catalog of eight scenarios**, so classification and the honest-option-list
  rule are mechanically complete for the four v0.1 formats.
  - **`constraint_representation`** resolves with `project` (keep the target's representable
    constraint subset, e.g. POSCAR `selective_dynamics`; the unrepresentable remainder is reported
    in `removed`) or `drop_all`. Either way one Assumption is recorded and **no** field is supplied
    — the kept constraints are genuine source data (selective-reductive, never fabricative).
  - `missing_velocities`, `missing_masses`, `missing_energy`, `missing_species`, and
    `truncate_corrupt_tail` are registered and classified but honestly **refuse** in this slice —
    their resolvers land in M8 (the velocity/mass family) and v0.2 Slice 2 (the parse-time
    scenarios). `missing_energy` is deliberately optionless (no scientifically defensible synthetic
    energy exists).
  - Option lists are **computed per source/target pair**, not static: the ✳`non_periodic` option of
    `missing_lattice` is offered only for a target that can express an open cell (extXYZ, never
    POSCAR), driven by a new machine-readable `allows_open_boundaries` write-capability flag
    (`docs/DECISIONS.md` D35). (`split_all` was the Slice-1 cut line — it lands in Slice 2, above.)
  - The Recovery Engine's dispatch is now a generalized dependency-ordered resolver table
    (`frame_selection` → `constraint_representation` → `missing_lattice`), replacing the hard-coded
    two-scenario branch (`docs/DECISIONS.md` D37).
- **A CONTCAR-with-velocities golden case** (`tests/golden/contcar/co-md-restart/`). CONTCAR was a
  round-trip *target* only; this synthetic case gives it a golden *source* with a Cartesian velocity
  block, so velocities now flow through the identity, two-hop, and three-hop round-trip matrices and
  the completeness invariant — previously the M8 velocity block was unit-tested but never exercised
  as system-level round-trip content.
- **Report-completeness property coverage for the fabricative recovery family**
  (`tests/property/test_fabricative_recovery_completeness.py`). `missing_velocities`
  (`zero_init`/`maxwell_boltzmann`) and the `maxwell_boltzmann → missing_masses` chain now flow
  through the **independently re-derived** M10 properties, not just the runtime completeness
  assertion — closing the gap where the opt-in fabricative path (never in the shared round-trip
  presets) reached only the runtime guard.

### Changed

- **A PARTIAL constraint capability now triggers recovery instead of auto-preserving.** A source
  carrying a non-empty `dynamics.constraints` list converted to a target that can represent only a
  *subset* of constraint kinds (POSCAR: `selective_dynamics`) no longer silently keeps-what-fits:
  *which* constraints survive changes the physics of a downstream relaxation, so it is now a recorded
  `constraint_representation` choice, and such a conversion **refuses without an explicit preset**.
  `NONE` capability stays ordinary bulk-reductive loss; `FULL` stays preserved; an empty
  `constraints=[]` preserves normally (`docs/DECISIONS.md` D36; `MASTER_SPEC` Revision 1.8).
- **Honest-loss annotations tightened.** An extXYZ `momenta` column now records the
  "velocities converted" parse-note even when it is explicitly all-zero (a source stating the atoms
  are at rest is information, §2 rule 3), and a CONTCAR velocity tail now annotates
  `source_units["velocities"] = "angstrom/fs"` with a parse-note, rather than storing the block
  with its unit left implicit.
- **Golden-corpus governance hardened (`docs/DECISIONS.md` D54).** Every data file under
  `tests/golden/` must now be claimed by a manifest — an unmanifested source/expectation, or the
  `manifest.yml` misspelling, fails CI rather than silently bypassing the license/hash/schema
  guarantees. Manifests gain a required `expected_sha256`, verified against `expected.canonical.json`
  exactly as `sha256` guards the source. The schema-lag bound is now two-sided (an expectation
  *ahead* of the current schema major is rejected as impossible, not just one too far behind). The
  two schema-serialization fixtures moved from `tests/golden/schema/` to `tests/schema/fixtures/`, so
  the `ATTRIBUTIONS.md` "every file is admitted only with a license" claim is now literally true.
- **Internal de-duplication (no behavior change).** The validation status-precedence and
  numeric-field→quantity tables are single-sourced in `xtalate.validation._shared`; the derived-path
  exclusion in `xtalate.schema.paths.DERIVED_PATHS`; the UTC-timestamp helper in `xtalate._time`.
  The single-frame reduction (re-index, `custom_per_frame` slice, `trajectory` drop) shared by
  `frame_selection` recovery and `split_all` export is now one `CanonicalObject.single_frame` method,
  so the two paths can never slice a reduced object differently. The M10 property harness deliberately
  keeps its own independent copies (D50).

### Fixed

- **A fabricated (`supplied`) field is no longer also listed `preserved` in the D51 flow
  (`docs/DECISIONS.md` D53).** When a `mixed` cell's only cell-bearing frame was dropped by
  `frame_selection` and `missing_lattice` fabricated a replacement, the report listed
  `cell.lattice_vectors`/`cell.pbc` in `preserved` **and** `removed` **and** `supplied` at once — the
  stale pre-flight optimistic-preserve prediction was never struck once recovery falsified it. The
  Conversion Engine now removes any `supplied` path from `preserved` (the two are mutually exclusive
  per path), leaving the honest **removed + supplied** pair D51 always documented.
  `absence_conformance` correspondingly exempts `supplied` paths from its must-be-absent check (a
  fabricated replacement is expected to reappear), applied identically in the runtime guard and,
  independently, in the M10 property re-derivation. Regression coverage in
  `tests/conversion/test_frame_reduction_completeness.py`.
- **JSON custom tolerance-table files with scientific-notation bounds now parse
  (`docs/DECISIONS.md` D55).** `--tolerance-profile ./table.json` routed through `yaml.safe_load`,
  whose YAML 1.1 float grammar reads dotless `1e-8` as the *string* `"1e-8"`, so a valid JSON table
  (exactly what `json.dumps` emits) failed with a confusing "must be a number". The CLI now parses
  `.json` files with `json.load` and other extensions with `yaml.safe_load`. Regression test in
  `tests/cli/test_cli.py`.
- **`frame_selection` no longer silently drops a per-frame field that lived only in a dropped
  frame (v0.2 M10).** Found by the stage-2 property test. When `frame_selection` reduced a trajectory
  to one structure, a per-frame path present *only* in the dropped frames (e.g. a `mixed`
  `dynamics.constraints`) was eliminated with no `removed` entry — silent loss (**P1**) that the
  runtime completeness invariant caught as a crash. `frame_selection` now records a `removed` entry
  for every per-frame path the reduction eliminates (`recovery.engine._per_frame_paths_lost`), and
  `conversion.engine` dedupes `removed` by path so a NONE-capability field flagged by both the
  capability diff and the reduction is listed once. Regression fixtures in
  `tests/conversion/test_frame_reduction_completeness.py`.
- **`constraint_representation=drop_all` now records the removal of an explicitly-unconstrained
  `constraints=[]` (v0.2 M10).** Also found by stage 2: an empty (present, §3.6) constraint list on
  the retained frame was nulled out of the write plan with a zero dropped-count and recorded in
  neither `preserved` nor `removed`. It is now reported `removed`.
- **A `mixed` cell converted to a lattice-requiring target no longer crashes the exporter (v0.2
  M10, D51).** A cell present in only some frames (`mixed`) whose cell-bearing frame `frame_selection`
  dropped left the POSCAR/CONTCAR exporter with no lattice and raised `ValueError`, because
  `missing_lattice` was detected only on a fully-`absent` required field. Pre-flight now offers
  `missing_lattice` on any *not-uniformly-present* required field, and the Recovery Engine resolves it
  **lazily** against the retained frame: fabricate a lattice for the cell-less frame (with a preset,
  never overwriting a real cell), refuse cleanly (without one), or no-op when the retained frame kept
  a real cell. The completeness invariant's P4 supplied-check is correspondingly relaxed to permit a
  path that is *both* `removed` (the dropped frame's cell) and `supplied` (the fabricated
  replacement) — honest, since both are reported. Regression fixtures in
  `tests/conversion/test_frame_reduction_completeness.py`; the M10 stage-2 generator now exercises
  `mixed` cells freely.
- **XYZ-with-comments → extXYZ no longer false-fails validation.** The extXYZ exporter writes a
  carried-through comment key (`xyz:comment`) faithfully, but the parser re-namespaced *every*
  comment key under `extxyz:`, so the value round-tripped under a changed path
  (`extxyz:xyz:comment`) and the Validation Engine's `metadata_preservation` check reported the
  planned path absent — marking every such conversion `failed`. The parser now skips the `extxyz:`
  tag for a key that already carries a `<format>:` namespace, so foreign keys round-trip verbatim
  while bare extXYZ keys are namespaced as before (`docs/DECISIONS.md` D41).
- **extXYZ → plain XYZ no longer false-fails on a foreign per-frame key (the D41 sibling).** Plain
  XYZ holds one free-text comment line per frame (`xyz:comment`) and nothing else, but its exporter
  declared the whole `custom_per_frame` container writable — so pre-flight predicted a foreign key
  (an extXYZ `config_type`) Preserved, the exporter silently dropped it, and `metadata_preservation`
  marked the conversion `failed`. `FormatCapabilities` gains `writable_custom_keys` (the per-key
  analogue of `representable_constraint_kinds`): an unwritable per-frame key is now honestly reported
  `removed`, while `xyz:comment` is still preserved (and the identity round-trip still passes) via a
  per-key write plan (`docs/DECISIONS.md` D42).
The remaining eight entries are a **post-v0.1 correctness pass** — defects found by a review that
exercised the shipped v0.1 code against real inputs, each reproduced, fixed, and pinned with a
regression test, folded into this release:

- **POSCAR/CONTCAR conversions no longer false-fail validation.** The scaling factor is now
  recorded as a `provenance` parse-note instead of `simulation.extra` (it is already folded into
  the lattice vectors, §4). Storing it in `simulation.extra` — which no exporter can carry — made
  *every* POSCAR→POSCAR/CONTCAR conversion fail `absence_conformance`, since the re-parse always
  re-derives a scale (`docs/DECISIONS.md` D34).
- **POSCAR exporter reports its element-grouping permutation** (`atom_permutation`). Any
  element-interleaved source (e.g. XYZ `H O H`) to POSCAR previously false-failed
  `species_preservation`/`positions_rmsd` as "chemistry lost" because validation compared under
  source order while the exporter had regrouped by element.
- **POSCAR coordinate-mode line now follows VASP semantics** — only `C/c/K/k` is Cartesian; every
  other line (`Direct`, `Fractional`, blank, garbage) is fractional, with an ambiguous line flagged
  (`POSCAR_AMBIGUOUS_COORDINATE_MODE`). The prior logic misread any non-`d` mode as Cartesian Å —
  silent scientific corruption.
- **Text parsers honor the error contract on non-UTF-8 input.** XYZ, extXYZ, and POSCAR now raise a
  structured `ParseError` (`*_ENCODING_ERROR`) instead of a raw `UnicodeDecodeError`.
- **extXYZ string-typed per-atom columns** (a `:S:` property such as a per-atom label) are carried
  as a JSON-scalar list instead of crashing on `astype(float)`.
- **CLI `convert --json -o PATH` writes the output file.** It previously reported success while
  silently writing nothing; the report JSON and the artifact are now independent outputs, and the
  file-write notice goes to stderr so stdout stays pure JSON.
- **Invalid `--recover` presets** exit cleanly (usage error) instead of printing a traceback.
- **POSCAR exporter rejects unrepresentable constraints** with a clear error instead of an
  `IndexError` when handed a non-`selective_dynamics` constraint.

## [0.1.0] — 2026-07-10

First release: the complete pure-Python **library + CLI** core. It converts between four
computational-chemistry formats while reporting — and independently re-validating — every
byte of scientific information kept, dropped, or fabricated.

### Added

- **Canonical Data Model** (`xtalate.schema`) — the single internal schema every parser
  writes and every exporter reads, with the normative absence convention (`None` = "never in
  the source" vs a real zero) and an on-demand `field_presence()` introspection.
- **Plugin SDK, Format Sniffer, and Capability Matrix** (`xtalate.sdk`,
  `xtalate.discovery`, `xtalate.capabilities`) — stable parser/exporter contracts, a
  generic confidence-scored sniffer, and a per-format, per-field read/write capability registry.
- **Formats** (`xtalate.parsers`, `xtalate.exporters`) — read and write for plain **XYZ**,
  **extended XYZ** (ASE-backed, with default-laundering), **POSCAR**, and **CONTCAR**, each with a
  golden round-trip and error-fixture suite.
- **Information Discovery Engine** (`xtalate.discovery`) — the ✓/✗ Discovery Report: a file's
  canonical-field inventory annotated with the detected format's read capability.
- **Conversion Engine** (`xtalate.conversion`) — the pre-flight capability diff, the
  `write_plan` discipline (materialized as a filtered `canonical′`), the Conversion Report, and
  the completeness invariant enforced as an always-on runtime assertion.
- **Recovery Engine** (`xtalate.recovery`) — explicit, preset-only resolution of the
  `frame_selection` and `missing_lattice` scenarios under the three-way hazard model; every
  choice recorded as an Assumption, and a structured **refusal** when no choice is supplied.
- **Validation Engine** (`xtalate.validation`) — the unconditional post-conversion re-parse
  and nine-check diff (Part 5 §2) under named tolerance profiles (`default`/`strict`/`loose`),
  plus stored-report re-thresholding.
- **CLI** (`xtalate`) — `inspect`, `convert`, `validate`, and `capabilities`, with the
  CI-native exit-code contract (`0`/`2`/`3`/`4`/`5`/`1`) and `--json` structured output.

### Known limitations (v0.1 scope)

- No web service, REST API, or UI (v0.5 / v0.6).
- CIF, XDATCAR, and ASE `.traj` — the remaining Phase-1 formats — are not yet implemented (v0.2+).
- Recovery is preset-only; tolerance profiles are the three named ones (custom tables are later
  seams).

[Unreleased]: https://github.com/jsong1218/Xtalate/compare/v1.1.0...HEAD
[1.1.0]: https://github.com/jsong1218/Xtalate/compare/v1.0.0...v1.1.0
[1.0.0]: https://github.com/jsong1218/Xtalate/compare/v0.7.0...v1.0.0
[0.7.0]: https://github.com/jsong1218/Xtalate/compare/v0.6.0...v0.7.0
[0.6.0]: https://github.com/jsong1218/Xtalate/compare/v0.5.0...v0.6.0
[0.5.0]: https://github.com/jsong1218/Xtalate/compare/v0.4.0...v0.5.0
[0.4.0]: https://github.com/jsong1218/Xtalate/compare/v0.3.0...v0.4.0
[0.3.0]: https://github.com/jsong1218/Xtalate/compare/v0.2.0...v0.3.0
[0.2.0]: https://github.com/jsong1218/Xtalate/compare/v0.1.0...v0.2.0
[0.1.0]: https://github.com/jsong1218/Xtalate/releases/tag/v0.1.0
