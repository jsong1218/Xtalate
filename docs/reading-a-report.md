# Reading a report

The Web UI shows a conversion as five stages: **Source**, **Contents**, **Target**, **Decisions**
and **Report**. Two of them use the same table, the *field table*. One row is one canonical field,
in the same order in both places. On **Target** it shows what the Capability Matrix *predicts*
before anything is submitted. On **Report** it shows what the Conversion Report and the Validation
Report *record* after the conversion ran. You can line a prediction up against its outcome row for
row.

This page defines every word those tables use. The words are the interface's own labels, and a
test in the frontend fails if they drift from this page.

## The prediction table (Target stage)

Columns: **Field**, **Prediction**, **Why**.

Rows are grouped by prediction, outcome-first: what needs a decision, then what will drop, then
what will carry. A group with no rows says so ("Nothing would be dropped.") rather than vanishing.

| Prediction | Meaning |
|---|---|
| **Needs a decision** | The target format requires this field and the source does not have it. The conversion will not guess: you choose a recovery on the **Decisions** stage, and your choice is recorded in the report as an Assumption. If you choose none, the conversion is refused. |
| **Will drop** | The source has this field and the target format cannot hold it. It will be listed as lost in the report. |
| **Will carry** | The source has this field and the target format can hold it. |

**Why** gives the Capability Matrix's reason, such as the condition behind a partial capability.

## The outcome table (Report stage)

Columns: **Field**, **Outcome**, **Detail**, **Residual**.

| Outcome | Meaning |
|---|---|
| **Assumed** | Xtalate supplied this value because you asked it to, through a recovery choice. The row names the choice and lists every field it filled. A repair you requested (for example, wrapping atoms into the cell) is also an Assumption, marked *Modified on request*. |
| **Lost** | The value was in the source and is not in the output. **Detail** gives the engine's reason verbatim. |
| **Warned** | The conversion completed, but the engine recorded something you should read. The Field column carries the warning's code. |
| **Kept** | The value was carried into the output. |

**Residual** is what the Validation Report measured for that field. The output is re-parsed and
diffed against the source Canonical Object within tolerance, for example a position RMSD in Å. The
value is coloured when its check warned or failed. A dash means no check measured that field, which
is not the same as a residual of zero.

The toolbar above the table can:

- group the rows by **Outcome** (the default) or by **Category** (Geometry, Simulation Cell,
  Trajectory, and so on);
- narrow them with the filter chips **All**, **Assumed**, **Lost**, **Warned** and **Kept**. Each
  chip shows its live count. Press `/` to focus the filter.

Filtering hides rows from view only. The report itself, its JSON export and its counts are
unchanged.

## A refused conversion

A refusal is a completed conversion, not an error. The **Report** stage opens with the refusal as its
headline, and the table still lists every field the engine looked at. Resolve-and-retry submits a
fresh conversion with your decision; the refused record stays in history as it was.

## The glyphs

Every outcome tag carries a glyph and a colour, and each has a text label for screen readers. The
colour is never the only signal.

| Glyph | Label |
|---|---|
| ✓ | Preserved |
| ✗ | Format cannot hold this |
| ○ | Not in this file |
| ✗ | Removed |
| ◆ | Assumption |
| ⚠ | Warning |
| ✕ | Failed |
| – | Skipped |
| ⟳ | Modified on request |
