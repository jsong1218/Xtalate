import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { WorkbenchLayout } from "./WorkbenchLayout";

// Toolbar mounts the ⌘K palette + theme/notify toggles, which need router + provider context the
// standalone shell test doesn't set up (see Toolbar.test.tsx) — that wiring is exercised there.
// This test only cares that the toolbar region exists and renders Toolbar's `banner` landmark, so
// Toolbar is mocked to a bare banner stand-in.
vi.mock("@/components/shell/Toolbar", () => ({
  Toolbar: () => <header>toolbar stub</header>,
}));

// SourceRail (Task 9) needs react-query + the recents localStorage source (see its own test) —
// irrelevant to this shell-structure test, so it is mocked to a bare nav stand-in that still
// reports the props WorkbenchLayout is responsible for deriving/owning.
const { sourceRailProps } = vi.hoisted(() => ({ sourceRailProps: vi.fn() }));
vi.mock("@/components/shell/SourceRail", () => ({
  SourceRail: (props: { activeFileId: string | null; collapsed: boolean; onToggle: () => void }) => {
    sourceRailProps(props);
    return <nav aria-label="Sources">sources rail stub</nav>;
  },
}));

const { usePathname } = vi.hoisted(() => ({ usePathname: vi.fn(() => "/") }));
vi.mock("next/navigation", () => ({
  usePathname,
  useSearchParams: () => new URLSearchParams(),
  useRouter: () => ({ replace: vi.fn(), push: vi.fn() }),
}));

// DrawerHost has its own suite (`components/drawers/DrawerHost.test.tsx`); here it is a stand-in
// that reports the file id the shell hands it.
vi.mock("@/components/drawers/DrawerHost", () => ({
  DrawerHost: ({ fileId }: { fileId: string }) => <aside aria-label="Drawer stub">{fileId}</aside>,
}));

// The status bar calls real react-query hooks on a `/f/<id>/...` route, so the transport is stubbed
// at the typed client (the repo convention) and every render needs a `QueryClientProvider`.
const apiGet = vi.fn();
const apiPost = vi.fn();
vi.mock("@/lib/api/client", () => ({
  apiClient: {
    GET: (...args: unknown[]) => apiGet(...args),
    POST: (...args: unknown[]) => apiPost(...args),
  },
}));

function renderLayout(children: React.ReactNode) {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { staleTime: Infinity, retry: false } },
  });
  return render(
    <QueryClientProvider client={queryClient}>
      <WorkbenchLayout>{children}</WorkbenchLayout>
    </QueryClientProvider>,
  );
}

describe("WorkbenchLayout", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    usePathname.mockReturnValue("/");
    window.localStorage.clear();
    apiPost.mockResolvedValue({ data: undefined, error: { code: "NOT_MOCKED" } });
    apiGet.mockResolvedValue({ data: undefined, error: { code: "NOT_MOCKED" } });
  });

  it("renders the workbench regions, with one main landmark", () => {
    renderLayout(<p>center</p>);
    expect(screen.getByRole("banner")).toBeInTheDocument(); // toolbar
    expect(screen.getAllByRole("main")).toHaveLength(1);
    expect(screen.getByRole("main")).toHaveAttribute("id", "main-content");
    expect(screen.getByRole("contentinfo")).toBeInTheDocument(); // status bar
    expect(screen.getByText("center")).toBeInTheDocument();
  });

  it("shows the drawers only on a file route, for that file", () => {
    renderLayout(<p>center</p>);
    expect(screen.queryByRole("complementary")).not.toBeInTheDocument();
  });

  it("hands the active file id to the drawers", () => {
    usePathname.mockReturnValue("/f/file-7/convert");
    renderLayout(<p>center</p>);
    expect(screen.getByRole("complementary", { name: "Drawer stub" })).toHaveTextContent("file-7");
  });

  it("makes the center region focusable for the skip-link target", () => {
    renderLayout(<p>center</p>);
    expect(screen.getByRole("main")).toHaveAttribute("tabIndex", "-1");
  });

  it("renders the real, single Sources rail — no competing landmark", () => {
    // The shell owns one persistent Sources rail (`SourceRail`, mocked above), for every route.
    renderLayout(<p>center</p>);
    expect(screen.getAllByRole("navigation", { name: "Sources" })).toHaveLength(1);
    expect(screen.queryByTestId("wb-sources-placeholder")).not.toBeInTheDocument();
  });

  it("derives the active file id from the route and passes it to SourceRail", () => {
    usePathname.mockReturnValue("/f/file-42/structure");
    renderLayout(<p>center</p>);
    expect(sourceRailProps).toHaveBeenCalledWith(
      expect.objectContaining({ activeFileId: "file-42" }),
    );
  });

  it("passes no active file id off a /f/ route", () => {
    usePathname.mockReturnValue("/formats");
    renderLayout(<p>center</p>);
    expect(sourceRailProps).toHaveBeenCalledWith(expect.objectContaining({ activeFileId: null }));
  });

  it("toggles the collapsed flag it owns when SourceRail's onToggle fires", () => {
    renderLayout(<p>center</p>);
    expect(sourceRailProps).toHaveBeenCalledWith(expect.objectContaining({ collapsed: false }));
    const { onToggle } = sourceRailProps.mock.calls[sourceRailProps.mock.calls.length - 1][0];
    act(() => {
      onToggle();
    });
    expect(sourceRailProps).toHaveBeenLastCalledWith(
      expect.objectContaining({ collapsed: true }),
    );
  });
});
