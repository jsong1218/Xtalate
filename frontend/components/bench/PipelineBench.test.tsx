import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import capabilities from "@/lib/capabilities/__fixtures__/capabilities.json";
import discovery from "@/lib/discovery/__fixtures__/discovery.extxyz.json";
import completedJob from "@/components/__fixtures__/job.completed.json";
import record from "@/components/__fixtures__/conversion.record.supplied-cell.json";
import { NotifyPreferenceProvider } from "@/lib/notify/NotifyPreferenceProvider";
import { PipelineBench } from "./PipelineBench";

/**
 * The bench end to end in jsdom (pipeline bench S2, D306): the stage statuses and the expanded row
 * come from the server's answers plus the URL, never from local progression state. The transport is
 * stubbed at the typed client so the real query wiring stays under test.
 */

let search = new URLSearchParams();
const replace = vi.fn();
const push = vi.fn();
vi.mock("next/navigation", () => ({
  useParams: () => ({ file_id: "file-1" }),
  usePathname: () => "/f/file-1",
  useSearchParams: () => search,
  useRouter: () => ({ replace, push }),
}));

const inspectionJob = {
  job_id: "inspect-1",
  kind: "inspect",
  state: "completed",
  result: { discovery_report: discovery },
};

const apiGet = vi.fn(async (path: string, init?: { params?: { path?: { job_id?: string } } }) => {
  if (path === "/v1/capabilities") return { data: capabilities, error: undefined };
  if (path === "/v1/jobs/{job_id}") {
    const id = init?.params?.path?.job_id;
    return { data: id === "inspect-1" ? inspectionJob : completedJob, error: undefined };
  }
  if (path === "/v1/conversions/{conversion_id}") return { data: record, error: undefined };
  return { data: undefined, error: { error: { code: "NOT_FOUND", message: path } } };
});
/** When set, the upload has expired: inspecting it answers NOT_FOUND (the record still exists). */
let uploadExpired = false;
const apiPost = vi.fn(async (path: string) => {
  if (path === "/v1/inspect") {
    if (uploadExpired) return { data: undefined, error: { error: { code: "NOT_FOUND", message: "expired" } } };
    return { data: { job_id: "inspect-1" }, error: undefined };
  }
  return { data: undefined, error: undefined };
});
vi.mock("@/lib/api/client", () => ({
  apiClient: {
    GET: (...args: [string, never]) => apiGet(...args),
    POST: (...args: [string]) => apiPost(...args),
  },
}));

function renderBench(conversionId?: string) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={client}>
      <NotifyPreferenceProvider>
        <PipelineBench fileId="file-1" conversionId={conversionId} />
      </NotifyPreferenceProvider>
    </QueryClientProvider>,
  );
}

beforeEach(() => {
  search = new URLSearchParams();
  uploadExpired = false;
  replace.mockClear();
  push.mockClear();
});

describe("PipelineBench", () => {
  it("opens on the target stage once the file has been read", async () => {
    renderBench();
    expect(await screen.findByRole("heading", { level: 1, name: "sample.extxyz" })).toBeInTheDocument();
    const target = await screen.findByRole("button", { name: /Target/, expanded: true });
    expect(target).toHaveAccessibleName(/Current step/);
    expect(screen.getByText(/^Detected\s/)).toBeInTheDocument();
    const strip = screen.getByRole("navigation", { name: "Pipeline stages" });
    expect(within(strip).getByRole("button", { name: /Target/ })).toHaveAttribute("aria-current", "step");
    const ledger = screen.getByRole("list", { name: "Conversion pipeline" });
    expect(within(ledger).getByRole("button", { name: /^1\s*Source/ })).toHaveAccessibleName(/Done/);
  });

  it("lets ?stage= expand another row without moving the current step", async () => {
    search = new URLSearchParams("stage=2");
    renderBench();
    // The row opens on the URL's word even before the file has been read.
    expect(await screen.findByRole("button", { name: /Contents/, expanded: true })).toBeInTheDocument();
    // Once it has, the current step moves to Target and the reader's choice still holds.
    await screen.findByText(/^Detected\s/);
    const strip = screen.getByRole("navigation", { name: "Pipeline stages" });
    expect(within(strip).getByRole("button", { name: /Target/ })).toHaveAttribute("aria-current", "step");
    const ledger = screen.getByRole("list", { name: "Conversion pipeline" });
    expect(within(ledger).getByRole("button", { name: /^3\s*Target/ })).toHaveAttribute("aria-expanded", "false");
  });

  it("writes the expanded row to the URL, folding it with stage=0", async () => {
    renderBench();
    const target = await screen.findByRole("button", { name: /Target/, expanded: true });
    target.click();
    expect(replace).toHaveBeenCalledWith("/f/file-1?stage=0", { scroll: false });
  });

  it("opens the report stage for a finished job named by ?job=", async () => {
    search = new URLSearchParams(`job=${completedJob.job_id}`);
    renderBench();
    const report = await screen.findByRole("button", { name: /Report/, expanded: true });
    expect(report).toHaveAccessibleName(/Current step/);
    // Only one h1 on the page: the embedded job surface does not add its own.
    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
  });

  it("splits a finished job: stage 4 reads back its decisions, stage 5 carries the report (S3)", async () => {
    search = new URLSearchParams(`job=${completedJob.job_id}&stage=4`);
    renderBench();
    expect(await screen.findByRole("button", { name: /Decisions/, expanded: true })).toBeInTheDocument();
    // The job fixture recorded no Assumption, so stage 4 says so instead of showing an empty list.
    expect(await screen.findByTestId("no-decision-needed")).toBeInTheDocument();
    // The report itself is not mounted under the decisions stage.
    expect(screen.queryByRole("heading", { name: "Conversion report" })).not.toBeInTheDocument();
  });

  it("the report route opens stage 5 on the durable record, on the paper surface (S3)", async () => {
    renderBench("conv-1");
    const reportStage = await screen.findByRole("button", { name: /Report/, expanded: true });
    expect(reportStage).toHaveAccessibleName(/Current step/);
    const body = await screen.findByTestId("conversion-record");
    expect(body).toHaveAttribute("data-surface", "paper");
    expect(body).toHaveAttribute("data-print-expand");
    // The bench's filename is the page's one h1; the record headline steps down to an h2.
    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
    expect(within(body).getByRole("heading", { level: 2, name: /^Converted — / })).toBeInTheDocument();
    // The record drives stages 3 and 4: the target it went to, and the two decisions it recorded.
    const ledger = screen.getByRole("list", { name: "Conversion pipeline" });
    expect(within(ledger).getByText("To xyz")).toBeInTheDocument();
    expect(within(ledger).getByText("2 decisions recorded")).toBeInTheDocument();
  });

  it("a record whose upload has expired still opens in full on stage 5 (reports outlive bytes)", async () => {
    uploadExpired = true;
    renderBench("conv-1");
    const body = await screen.findByTestId("conversion-record");
    expect(within(body).getByRole("heading", { level: 2, name: /^Converted — / })).toBeInTheDocument();
    // With no Discovery Report, the page's h1 is the record's own source filename.
    expect(
      screen.getByRole("heading", { level: 1, name: record.conversion_report.source.filename }),
    ).toBeInTheDocument();
    const ledger = screen.getByRole("list", { name: "Conversion pipeline" });
    expect(await within(ledger).findByText(/The source could not be read/)).toBeInTheDocument();
  });
});
