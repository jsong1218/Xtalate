import { act, fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useSyncExternalStore } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { drawerStorageKey } from "@/lib/drawers/drawerState";
import { DrawerHost } from "./DrawerHost";

// A tiny in-memory URL so `router.replace` really changes what `useSearchParams` returns.
const { url, replace } = vi.hoisted(() => {
  const listeners = new Set<() => void>();
  const url = {
    pathname: "/f/file-1",
    search: "",
    subscribe(cb: () => void) {
      listeners.add(cb);
      return () => listeners.delete(cb);
    },
    set(href: string) {
      const [p, q = ""] = href.split("?");
      url.pathname = p;
      url.search = q;
      listeners.forEach((cb) => cb());
    },
  };
  return { url, replace: vi.fn((href: string) => url.set(href)) };
});

vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace }),
  usePathname: () => useSyncExternalStore(url.subscribe, () => url.pathname),
  useSearchParams: () =>
    new URLSearchParams(useSyncExternalStore(url.subscribe, () => url.search)),
}));

// The drawer bodies have their own tests; here they are stubs that show what the host handed them.
vi.mock("./RawDrawer", () => ({
  RawDrawer: ({ fileId }: { fileId: string }) => (
    <>
      <p>Raw body for {fileId}</p>
      <div aria-modal="true" data-testid="inner-modal" tabIndex={-1}>
        An overlay opened from the drawer
      </div>
    </>
  ),
}));
vi.mock("./ProvenanceDrawer", () => ({
  ProvenanceDrawer: ({ fileId, conversionId }: { fileId: string; conversionId: string | null }) => (
    <p>
      Provenance body for {fileId}, conversion {conversionId ?? "none"}
    </p>
  ),
}));
vi.mock("./StructureDrawer", () => ({
  default: ({ fileId, conversionId }: { fileId: string; conversionId: string | null }) => (
    <p>
      Structure body for {fileId}, conversion {conversionId ?? "none"}
    </p>
  ),
}));
vi.mock("./AnalysisDrawer", () => ({
  default: ({ fileId }: { fileId: string }) => <p>Analysis body for {fileId}</p>,
}));

function setViewport(desktop: boolean) {
  window.matchMedia = vi.fn().mockImplementation((query: string) => ({
    matches: desktop,
    media: query,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
  }));
}

// jsdom has no PointerEvent, so `fireEvent.pointer*` would drop `clientX`. A MouseEvent subclass
// carries the coordinates the drag handler reads.
if (typeof window.PointerEvent === "undefined") {
  class TestPointerEvent extends MouseEvent {
    pointerId: number;
    constructor(type: string, init: PointerEventInit = {}) {
      super(type, init);
      this.pointerId = init.pointerId ?? 0;
    }
  }
  window.PointerEvent = TestPointerEvent as unknown as typeof PointerEvent;
}

class MemorySession {
  private store = new Map<string, string>();
  getItem(k: string) {
    return this.store.get(k) ?? null;
  }
  setItem(k: string, v: string) {
    this.store.set(k, v);
  }
  clear() {
    this.store.clear();
  }
}
const session = new MemorySession();

beforeEach(() => {
  Object.defineProperty(window, "sessionStorage", { value: session, configurable: true });
  session.clear();
  replace.mockClear();
  url.pathname = "/f/file-1";
  url.search = "";
  setViewport(true);
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe("DrawerHost", () => {
  it("renders a vertical tablist of the four drawers with no drawer open", () => {
    render(<DrawerHost fileId="file-1" />);
    const list = screen.getByRole("tablist", { name: "Drawers" });
    expect(list).toHaveAttribute("aria-orientation", "vertical");
    const tabs = screen.getAllByRole("tab");
    expect(tabs.map((t) => t.textContent)).toEqual(["Structure", "Raw", "Provenance", "Analysis"]);
    expect(screen.queryByRole("complementary")).not.toBeInTheDocument();
    // Roving tabindex: exactly one tab is in the tab order.
    expect(tabs.filter((t) => t.tabIndex === 0)).toHaveLength(1);
  });

  it("opens a drawer through the URL, labelled by its tab", async () => {
    render(<DrawerHost fileId="file-1" />);
    await userEvent.click(screen.getByRole("tab", { name: "Raw" }));
    expect(replace).toHaveBeenLastCalledWith("/f/file-1?drawer=raw", { scroll: false });
    const drawer = screen.getByRole("complementary", { name: "Raw" });
    expect(drawer).toHaveTextContent("Raw body for file-1");
    expect(screen.getByRole("tab", { name: "Raw" })).toHaveAttribute("aria-selected", "true");
    expect(screen.getAllByRole("complementary")).toHaveLength(1);
  });

  it("opens from the URL and keeps other query parameters when closing", async () => {
    url.search = "job=j1&drawer=structure";
    render(<DrawerHost fileId="file-1" />);
    expect(screen.getByRole("complementary", { name: "Structure" })).toBeInTheDocument();
    // The heavy drawers are code-split: their body arrives after the chunk loads.
    expect(await screen.findByText("Structure body for file-1, conversion none")).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Close Structure" }));
    expect(replace).toHaveBeenLastCalledWith("/f/file-1?job=j1", { scroll: false });
    expect(screen.queryByRole("complementary")).not.toBeInTheDocument();
    expect(screen.getByRole("tab", { name: "Structure" })).toHaveFocus();
  });

  it("closes when the selected tab is clicked again, and on Escape", async () => {
    render(<DrawerHost fileId="file-1" />);
    const tab = screen.getByRole("tab", { name: "Analysis" });
    await userEvent.click(tab);
    expect(screen.getByRole("complementary", { name: "Analysis" })).toBeInTheDocument();
    await userEvent.click(tab);
    expect(screen.queryByRole("complementary")).not.toBeInTheDocument();

    await userEvent.click(tab);
    fireEvent.keyDown(screen.getByRole("complementary"), { key: "Escape" });
    expect(screen.queryByRole("complementary")).not.toBeInTheDocument();
    expect(tab).toHaveFocus();
  });

  it("leaves an Escape from a modal inside the drawer to that modal", async () => {
    render(<DrawerHost fileId="file-1" />);
    await userEvent.click(screen.getByRole("tab", { name: "Raw" }));
    fireEvent.keyDown(screen.getByTestId("inner-modal"), { key: "Escape" });
    expect(screen.getByRole("complementary", { name: "Raw" })).toBeInTheDocument();
    expect(replace).toHaveBeenLastCalledWith("/f/file-1?drawer=raw", { scroll: false });
  });

  it("toggles a drawer with its letter and closes it on Escape from anywhere", async () => {
    render(<DrawerHost fileId="file-1" />);
    fireEvent.keyDown(document.body, { key: "p" });
    expect(screen.getByRole("complementary", { name: "Provenance" })).toBeInTheDocument();
    fireEvent.keyDown(document.body, { key: "a" });
    expect(screen.getByRole("complementary", { name: "Analysis" })).toBeInTheDocument();
    fireEvent.keyDown(document.body, { key: "a" });
    expect(screen.queryByRole("complementary")).not.toBeInTheDocument();

    fireEvent.keyDown(document.body, { key: "s" });
    expect(screen.getByRole("complementary", { name: "Structure" })).toBeInTheDocument();
    fireEvent.keyDown(document.body, { key: "Escape" });
    expect(screen.queryByRole("complementary")).not.toBeInTheDocument();
    expect(screen.getByRole("tab", { name: "Structure" })).toHaveFocus();
  });

  it("ignores the drawer letters while typing", () => {
    render(
      <>
        <input aria-label="A field" />
        <DrawerHost fileId="file-1" />
      </>,
    );
    fireEvent.keyDown(screen.getByRole("textbox", { name: "A field" }), { key: "r" });
    expect(screen.queryByRole("complementary")).not.toBeInTheDocument();
  });

  it("moves focus between tabs with the arrow keys, Home and End", async () => {
    render(<DrawerHost fileId="file-1" />);
    const first = screen.getByRole("tab", { name: "Structure" });
    first.focus();
    await userEvent.keyboard("{ArrowDown}");
    expect(screen.getByRole("tab", { name: "Raw" })).toHaveFocus();
    await userEvent.keyboard("{ArrowUp}{ArrowUp}");
    expect(screen.getByRole("tab", { name: "Analysis" })).toHaveFocus();
    await userEvent.keyboard("{Home}");
    expect(first).toHaveFocus();
    await userEvent.keyboard("{End}");
    expect(screen.getByRole("tab", { name: "Analysis" })).toHaveFocus();
  });

  it("resizes from the keyboard within 320–720 and remembers the width", async () => {
    url.search = "drawer=raw";
    render(<DrawerHost fileId="file-1" />);
    const handle = screen.getByRole("separator", { name: "Resize Raw drawer" });
    expect(handle).toHaveAttribute("aria-valuenow", "400");
    expect(handle).toHaveAttribute("aria-valuemin", "320");
    expect(handle).toHaveAttribute("aria-valuemax", "720");
    handle.focus();
    await userEvent.keyboard("{ArrowLeft}");
    expect(handle).toHaveAttribute("aria-valuenow", "416");
    await userEvent.keyboard("{ArrowRight}{ArrowRight}");
    expect(handle).toHaveAttribute("aria-valuenow", "384");
    await userEvent.keyboard("{End}");
    expect(handle).toHaveAttribute("aria-valuenow", "720");
    await userEvent.keyboard("{ArrowLeft}");
    expect(handle).toHaveAttribute("aria-valuenow", "720");
    await userEvent.keyboard("{Home}");
    expect(handle).toHaveAttribute("aria-valuenow", "320");
    expect(screen.getByRole("complementary")).toHaveStyle({ width: "320px" });
    expect(JSON.parse(session.getItem(drawerStorageKey("file-1")) ?? "{}")).toEqual({
      tab: "raw",
      width: 320,
    });
  });

  it("resizes by pointer drag and writes the width when the drag ends", () => {
    url.search = "drawer=raw";
    render(<DrawerHost fileId="file-1" />);
    const handle = screen.getByRole("separator");
    fireEvent.pointerDown(handle, { clientX: 500, pointerId: 1 });
    fireEvent.pointerMove(handle, { clientX: 440, pointerId: 1 });
    expect(handle).toHaveAttribute("aria-valuenow", "460");
    expect(session.getItem(drawerStorageKey("file-1"))).toBeNull();
    fireEvent.pointerUp(handle, { clientX: 400, pointerId: 1 });
    expect(handle).toHaveAttribute("aria-valuenow", "500");
    expect(JSON.parse(session.getItem(drawerStorageKey("file-1")) ?? "{}")).toEqual({
      tab: "raw",
      width: 500,
    });
  });

  it("restores the remembered drawer and width when the URL names none", () => {
    session.setItem(drawerStorageKey("file-1"), JSON.stringify({ tab: "provenance", width: 560 }));
    render(<DrawerHost fileId="file-1" />);
    expect(replace).toHaveBeenCalledWith("/f/file-1?drawer=provenance", { scroll: false });
    expect(screen.getByRole("complementary", { name: "Provenance" })).toHaveStyle({
      width: "560px",
    });
  });

  it("does not reopen a drawer that was closed", async () => {
    url.search = "drawer=raw";
    const { unmount } = render(<DrawerHost fileId="file-1" />);
    await userEvent.click(screen.getByRole("button", { name: "Close Raw" }));
    unmount();
    replace.mockClear();
    render(<DrawerHost fileId="file-1" />);
    expect(replace).not.toHaveBeenCalled();
    expect(screen.queryByRole("complementary")).not.toBeInTheDocument();
  });

  it("hands the drawers the conversion named by a report route, and none elsewhere", async () => {
    url.pathname = "/f/file-1/report/conv-9";
    url.search = "drawer=provenance";
    const { unmount } = render(<DrawerHost fileId="file-1" />);
    expect(screen.getByText("Provenance body for file-1, conversion conv-9")).toBeInTheDocument();
    unmount();
    url.pathname = "/f/file-1";
    url.search = "job=j1&drawer=provenance";
    render(<DrawerHost fileId="file-1" />);
    expect(screen.getByText("Provenance body for file-1, conversion none")).toBeInTheDocument();
  });

  it("drops the compare flag when it leaves the Structure drawer", async () => {
    url.pathname = "/f/file-1/report/conv-9";
    url.search = "drawer=structure&compare=1";
    render(<DrawerHost fileId="file-1" />);
    await userEvent.click(screen.getByRole("tab", { name: "Raw" }));
    expect(replace).toHaveBeenLastCalledWith("/f/file-1/report/conv-9?drawer=raw", { scroll: false });
  });

  it("lets the URL win over the remembered tab", () => {
    session.setItem(drawerStorageKey("file-1"), JSON.stringify({ tab: "provenance", width: 400 }));
    url.search = "drawer=analysis";
    render(<DrawerHost fileId="file-1" />);
    expect(replace).not.toHaveBeenCalled();
    expect(screen.getByRole("complementary", { name: "Analysis" })).toBeInTheDocument();
  });

  it("survives a blocked sessionStorage", async () => {
    Object.defineProperty(window, "sessionStorage", {
      configurable: true,
      get() {
        throw new Error("blocked");
      },
    });
    render(<DrawerHost fileId="file-1" />);
    await userEvent.click(screen.getByRole("tab", { name: "Raw" }));
    expect(screen.getByRole("complementary", { name: "Raw" })).toBeInTheDocument();
  });

  it("uses a modal sheet with the same tabs below 1024 px", async () => {
    setViewport(false);
    render(<DrawerHost fileId="file-1" />);
    const railTab = screen.getByRole("tab", { name: "Raw" });
    await userEvent.click(railTab);
    const sheet = screen.getByRole("dialog", { name: "Raw" });
    expect(screen.queryByRole("complementary")).not.toBeInTheDocument();
    const sheetTabs = screen.getAllByRole("tablist", { name: "Drawers" });
    expect(sheetTabs).toHaveLength(2);
    expect(sheet).toContainElement(sheetTabs[1]);
    expect(sheet).toHaveTextContent("Raw body for file-1");

    // Switching tab inside the sheet keeps it open on the new drawer.
    await act(async () => {
      await userEvent.click(within(sheet).getByRole("tab", { name: "Provenance" }));
    });
    expect(screen.getByRole("dialog", { name: "Provenance" })).toBeInTheDocument();

    await userEvent.click(screen.getByRole("button", { name: "Close Provenance" }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });
});
