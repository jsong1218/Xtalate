import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { clearRawUploads, rememberRawUpload } from "@/lib/drawers/rawUpload";
import { ProvenanceDrawer } from "./ProvenanceDrawer";
import { RawDrawer } from "./RawDrawer";
import { StructureDrawer } from "./StructureDrawer";

/**
 * The bodies of the Raw, Provenance and Structure drawers (pipeline bench S4). The transport is
 * stubbed at the hooks: `useInspection` for the Discovery Report and `useQuery` for the record.
 */

const { state, replace } = vi.hoisted(() => ({
  state: {
    search: "",
    pathname: "/f/file-1/report/conv-9",
    inspection: { status: "loading" } as unknown,
    query: { isError: false, data: undefined } as unknown,
  },
  replace: vi.fn(),
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace }),
  usePathname: () => state.pathname,
  useSearchParams: () => new URLSearchParams(state.search),
}));
vi.mock("@/lib/api/useInspection", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/api/useInspection")>()),
  useInspection: () => state.inspection,
}));
vi.mock("@tanstack/react-query", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@tanstack/react-query")>()),
  useQuery: () => state.query,
}));
vi.mock("@/lib/geometry/useGeometry", () => ({
  useFileGeometry: () => ({ status: "loading" }),
  useConversionGeometry: () => ({ status: "loading" }),
}));
vi.mock("@/components/StructureTab", () => ({
  StructureTab: ({ trajectorySource }: { trajectorySource: { kind: string } }) => (
    <p>Structure of the {trajectorySource.kind === "file" ? "source file" : "output"}</p>
  ),
}));
vi.mock("@/components/Provenance", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/components/Provenance")>()),
  Provenance: () => <p>The record&apos;s provenance</p>,
}));
vi.mock("@/components/CompareTab", () => ({
  CompareTab: ({ stacked }: { stacked?: boolean }) => <p>{stacked ? "Stacked comparison" : "Comparison"}</p>,
}));

const discoveryReport = {
  file: { filename: "water.xyz", size_bytes: 1234, sha256: "ab".repeat(32) },
  format: {
    format_id: "xyz",
    format_name: "XYZ",
    confidence: 0.85,
    overridden: false,
    ambiguous: true,
    sniff_evidence: [
      { format_id: "xyz", confidence: 0.85 },
      { format_id: "extxyz", confidence: 0.4 },
    ],
  },
  structure: { frame_count: 1, atom_count: 3, species: ["H", "O"] },
  fields: [
    { path: "provenance.source_software", status: "absent" },
    { path: "geometry.positions", status: "present" },
  ],
  extras: [],
  issues: [],
  schema_version: "1.0.0",
};

function record(status: "success" | "refused", assumptions: { id: string; description: string }[] = []) {
  return {
    conversion_id: "conv-9",
    conversion_report: { status, assumptions },
    validation_report: null,
  };
}

beforeEach(() => {
  window.sessionStorage.clear();
  clearRawUploads();
  replace.mockClear();
  state.search = "";
  state.pathname = "/f/file-1/report/conv-9";
  state.inspection = { status: "loading" };
  state.query = { isError: false, data: undefined };
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe("RawDrawer", () => {
  it("says so when this browser holds nothing of the file", async () => {
    render(<RawDrawer fileId="file-1" />);
    expect(await screen.findByTestId("raw-absent")).toHaveTextContent(
      "This browser does not hold this file's bytes.",
    );
  });

  it("shows the held file with line numbers and a download of the original", async () => {
    vi.spyOn(URL, "createObjectURL").mockReturnValue("blob:raw-1");
    vi.spyOn(URL, "revokeObjectURL").mockImplementation(() => {});
    await rememberRawUpload("file-1", new File(["3\nwater\nO 0 0 0\n"], "water.xyz"));
    render(<RawDrawer fileId="file-1" />);
    const lines = await screen.findByTestId("raw-lines");
    expect([...lines.querySelectorAll("li")].map((li) => li.textContent)).toEqual(["13", "2water", "3O 0 0 0"]);
    expect(screen.getByTestId("raw-extent")).toHaveTextContent("Showing 16 bytes of 16 bytes");
    expect(screen.getByRole("link", { name: "Download the original" })).toHaveAttribute("href", "blob:raw-1");
    expect(screen.getByRole("region", { name: "Contents of water.xyz" })).toBeInTheDocument();
  });

  it("after a reload, shows the stored preview and says the original is gone", async () => {
    await rememberRawUpload("file-1", new File(["1\nH\n"], "h.xyz"));
    clearRawUploads(); // the reload: the File is gone, the preview stays
    render(<RawDrawer fileId="file-1" />);
    expect(await screen.findByTestId("raw-lines")).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: "Download the original" })).not.toBeInTheDocument();
    expect(screen.getByText("The original can be downloaded only before this tab reloads.")).toBeInTheDocument();
  });

  it("gives a binary file no text preview", async () => {
    await rememberRawUpload("file-1", new File([new Uint8Array([1, 0, 2])], "x.traj"));
    clearRawUploads();
    render(<RawDrawer fileId="file-1" />);
    expect(await screen.findByTestId("raw-binary")).toBeInTheDocument();
    expect(screen.getByTestId("raw-extent")).toHaveTextContent("3 bytes, binary");
    expect(screen.queryByTestId("raw-lines")).not.toBeInTheDocument();
  });
});

describe("ProvenanceDrawer", () => {
  it("on the bench, lists the file's identity, recognition and provenance fields", () => {
    state.inspection = { status: "ready", report: discoveryReport };
    render(<ProvenanceDrawer fileId="file-1" conversionId={null} />);
    const list = screen.getByTestId("file-provenance");
    expect(list).toHaveTextContent("water.xyz");
    expect(list).toHaveTextContent("1,234 bytes");
    expect(list).toHaveTextContent("Detected with 85% confidence, ambiguous");
    expect(list).toHaveTextContent("extxyz (40%)");
    expect(list).toHaveTextContent("1.0.0");
    const fields = screen.getByRole("region", { name: "Provenance fields in the file" });
    expect(fields).toHaveTextContent("Absent");
    expect(fields).not.toHaveTextContent("Present");
  });

  it("on a report route, says every Assumption, or that there were none", () => {
    state.query = {
      isError: false,
      data: record("success", [{ id: "A1", description: "Filled masses for 3 atoms." }]),
    };
    const { unmount } = render(<ProvenanceDrawer fileId="file-1" conversionId="conv-9" />);
    const section = screen.getByRole("region", { name: "Assumptions" });
    expect(section).toHaveTextContent("A1");
    expect(section).toHaveTextContent("Filled masses for 3 atoms.");
    unmount();
    state.query = { isError: false, data: record("success") };
    render(<ProvenanceDrawer fileId="file-1" conversionId="conv-9" />);
    expect(screen.getByRole("region", { name: "Assumptions" })).toHaveTextContent(
      "None. The conversion supplied nothing the source lacked.",
    );
  });
});

describe("StructureDrawer", () => {
  it("on the bench, shows the source file", () => {
    render(<StructureDrawer fileId="file-1" conversionId={null} />);
    expect(screen.getByText("Structure of the source file")).toBeInTheDocument();
    expect(screen.queryByRole("tablist")).not.toBeInTheDocument();
  });

  it("on a report route, opens on Output and switches to Compare through the URL", async () => {
    state.query = { isError: false, data: record("success") };
    const { rerender } = render(<StructureDrawer fileId="file-1" conversionId="conv-9" />);
    const list = screen.getByRole("tablist", { name: "Structure view" });
    expect(list).toBeInTheDocument();
    expect(screen.getByRole("tab", { name: "Output" })).toHaveAttribute("aria-selected", "true");
    expect(screen.getByText("Structure of the output")).toBeInTheDocument();

    await userEvent.click(screen.getByRole("tab", { name: "Compare" }));
    expect(replace).toHaveBeenLastCalledWith("/f/file-1/report/conv-9?compare=1", { scroll: false });
    state.search = "compare=1";
    rerender(<StructureDrawer fileId="file-1" conversionId="conv-9" />);
    expect(screen.getByRole("tab", { name: "Compare" })).toHaveAttribute("aria-selected", "true");
    expect(screen.getByText("Stacked comparison")).toBeInTheDocument();

    screen.getByRole("tab", { name: "Compare" }).focus();
    await userEvent.keyboard("{Home}");
    expect(replace).toHaveBeenLastCalledWith("/f/file-1/report/conv-9", { scroll: false });
  });

  it("for a refused conversion, shows the source file and says why", () => {
    state.query = { isError: false, data: record("refused") };
    render(<StructureDrawer fileId="file-1" conversionId="conv-9" />);
    expect(screen.getByText(/This conversion was refused and wrote no output/)).toBeInTheDocument();
    expect(screen.getByText("Structure of the source file")).toBeInTheDocument();
    expect(screen.queryByRole("tablist")).not.toBeInTheDocument();
  });
});
