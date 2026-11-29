import { Inventory } from "@/components/Inventory";
import type { DiscoveryReport } from "@/lib/report/types";

/**
 * Stage 2, Contents (pipeline bench S2, D306; redesign §5): what the file holds, per canonical
 * field, with parse warnings banded above. The existing Discovery inventory is the body unchanged;
 * the S6 reskin restyles it as the present/absent list grouped by schema category.
 */
export function ContentsStage({ report }: { report: DiscoveryReport }) {
  return <Inventory report={report} />;
}
