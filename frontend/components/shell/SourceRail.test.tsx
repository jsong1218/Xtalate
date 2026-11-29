import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { resetSelectionForTests } from "@/lib/batch/selection";
import { pushRecent } from "@/lib/prefs/recents";
import { SourceRail } from "./SourceRail";

const push = vi.fn();
vi.mock("next/navigation", () => ({
  useRouter: () => ({ push, replace: vi.fn() }),
  usePathname: () => "/",
  useSearchParams: () => new URLSearchParams(),
}));

/**
 * The workbench Sources rail (v2.0 addendums, Task 9; design spec §"Shell architecture" — "Session
 * files with format badges; drop-to-add; collapsible"). Its data is this browser's localStorage
 * recents merged with `/v1/history` (`lib/prefs/recents.ts`, whose own test covers the merge); this
 * test pins the persisted half (the history query is left to fail fast against no server).
 */
beforeEach(() => {
  window.localStorage.clear();
  window.sessionStorage.clear();
  resetSelectionForTests();
  push.mockClear();
});

function renderRail(
  props: Partial<{ activeFileId: string | null; collapsed: boolean; onToggle: () => void }> = {},
) {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { staleTime: Infinity, retry: false } },
  });
  const onToggle = props.onToggle ?? vi.fn();
  const utils = render(
    <QueryClientProvider client={queryClient}>
      <SourceRail
        activeFileId={props.activeFileId ?? null}
        collapsed={props.collapsed ?? false}
        onToggle={onToggle}
      />
    </QueryClientProvider>,
  );
  return { onToggle, ...utils };
}

describe("SourceRail", () => {
  it("renders a labeled Sources landmark", () => {
    renderRail();
    expect(screen.getByRole("navigation", { name: "Sources" })).toBeInTheDocument();
  });

  it("shows the empty state when there are no session files", () => {
    renderRail();
    expect(screen.getByText("No files yet. Drop one to begin.")).toBeInTheDocument();
  });

  it("offers a simple add-file affordance in the empty state", () => {
    renderRail();
    expect(screen.getByRole("link", { name: /add file/i })).toHaveAttribute("href", "/");
  });

  it("steps through the rail's files with j and k", async () => {
    for (const [key, at] of [
      ["fa", "2026-08-30T00:00:00Z"],
      ["fb", "2026-08-31T00:00:00Z"],
    ] as const) {
      pushRecent({ key, href: `/f/${key}`, filename: `${key}.xyz`, format_id: "xyz", last_seen_at: at });
    }
    renderRail({ activeFileId: null });
    const links = await screen.findAllByRole("link", { name: /f[ab]\.xyz/ });
    const hrefs = links.map((l) => l.getAttribute("href"));
    fireEvent.keyDown(window, { key: "j" });
    expect(push).toHaveBeenLastCalledWith(hrefs[0]);
    fireEvent.keyDown(window, { key: "k" });
    expect(push).toHaveBeenLastCalledWith(hrefs[hrefs.length - 1]);
  });

  it("moves from the active file and stops at the ends", async () => {
    for (const [key, at] of [
      ["fa", "2026-08-30T00:00:00Z"],
      ["fb", "2026-08-31T00:00:00Z"],
    ] as const) {
      pushRecent({ key, href: `/f/${key}`, filename: `${key}.xyz`, format_id: "xyz", last_seen_at: at });
    }
    const first = renderRail({ activeFileId: "fa" });
    const hrefs = (await screen.findAllByRole("link", { name: /f[ab]\.xyz/ })).map((l) => l.getAttribute("href"));
    first.unmount();
    const firstKey = hrefs[0]?.slice(3) ?? "";
    renderRail({ activeFileId: firstKey });
    await screen.findAllByRole("link", { name: /f[ab]\.xyz/ });
    fireEvent.keyDown(window, { key: "k" });
    expect(push).not.toHaveBeenCalled();
    fireEvent.keyDown(window, { key: "j" });
    expect(push).toHaveBeenLastCalledWith(hrefs[1]);
  });

  it("lists a session file with its format badge, linking to its workspace", async () => {
    pushRecent({
      key: "f123",
      href: "/f/f123",
      filename: "run.extxyz",
      format_id: "extxyz",
      last_seen_at: "2026-08-30T00:00:00Z",
    });
    renderRail();
    const link = await screen.findByRole("link", { name: /run\.extxyz/ });
    expect(link).toHaveAttribute("href", "/f/f123");
    expect(screen.getByText("extxyz")).toBeInTheDocument();
  });

  it("gives a file known only from recents one done mark and an 'Uploaded' label", async () => {
    pushRecent({
      key: "f123",
      href: "/f/f123",
      filename: "run.extxyz",
      format_id: "extxyz",
      last_seen_at: "2026-08-30T00:00:00Z",
    });
    renderRail();
    const link = await screen.findByRole("link", { name: /run\.extxyz/ });
    const dots = link.querySelector('[data-testid="rail-stage-dots"]');
    expect(dots).toHaveTextContent("Uploaded");
    const marks = Array.from(dots?.querySelectorAll("[data-mark]") ?? []).map((el) =>
      el.getAttribute("data-mark"),
    );
    expect(marks).toEqual(["done", "none", "none", "none", "none"]);
  });

  it("marks the active file with aria-current, leaving other files unmarked", async () => {
    pushRecent({
      key: "f123",
      href: "/f/f123",
      filename: "run.extxyz",
      format_id: "extxyz",
      last_seen_at: "2026-08-30T00:00:00Z",
    });
    pushRecent({
      key: "f456",
      href: "/f/f456",
      filename: "other.xyz",
      format_id: "xyz",
      last_seen_at: "2026-08-30T00:01:00Z",
    });
    renderRail({ activeFileId: "f123" });
    const active = await screen.findByRole("link", { name: /run\.extxyz/ });
    expect(active).toHaveAttribute("aria-current", "page");
    const inactive = screen.getByRole("link", { name: /other\.xyz/ });
    expect(inactive).not.toHaveAttribute("aria-current");
  });

  it("exposes a collapse toggle button with aria-expanded reflecting the expanded state", () => {
    const { onToggle } = renderRail({ collapsed: false });
    const button = screen.getByRole("button", { name: /collapse/i });
    expect(button).toHaveAttribute("aria-expanded", "true");
    button.click();
    expect(onToggle).toHaveBeenCalledTimes(1);
  });

  it("completes the WAI-ARIA disclosure pattern: aria-controls names the rendered content's id", () => {
    // Empty state: the toggle's aria-controls must resolve to a real element on the page.
    renderRail({ collapsed: false });
    const button = screen.getByRole("button", { name: /collapse/i });
    const controlsId = button.getAttribute("aria-controls");
    expect(controlsId).toBeTruthy();
    expect(document.getElementById(controlsId as string)).toContainElement(
      screen.getByText("No files yet. Drop one to begin."),
    );
  });

  it("keeps the same aria-controls id pointed at the file list once files exist", async () => {
    pushRecent({
      key: "f123",
      href: "/f/f123",
      filename: "run.extxyz",
      format_id: "extxyz",
      last_seen_at: "2026-08-30T00:00:00Z",
    });
    renderRail({ collapsed: false });
    const button = screen.getByRole("button", { name: /collapse/i });
    const controlsId = button.getAttribute("aria-controls");
    const link = await screen.findByRole("link", { name: /run\.extxyz/ });
    expect(document.getElementById(controlsId as string)).toContainElement(link);
  });

  it("hides the file list and shows an expand control when collapsed", async () => {
    pushRecent({
      key: "f123",
      href: "/f/f123",
      filename: "run.extxyz",
      format_id: "extxyz",
      last_seen_at: "2026-08-30T00:00:00Z",
    });
    renderRail({ collapsed: true });
    const button = screen.getByRole("button", { name: /expand/i });
    expect(button).toHaveAttribute("aria-expanded", "false");
    expect(screen.queryByRole("link", { name: /run\.extxyz/ })).not.toBeInTheDocument();
  });

  it("ticks files for a batch, and offers the batch set-up once two are ticked (S5, D309)", async () => {
    for (const [key, filename] of [
      ["f1", "a.xyz"],
      ["f2", "b.xyz"],
    ]) {
      pushRecent({ key, href: `/f/${key}`, filename, format_id: "xyz", last_seen_at: "2026-08-30T00:00:00Z" });
    }
    renderRail();
    fireEvent.click(await screen.findByRole("checkbox", { name: "Select a.xyz for a batch" }));
    expect(screen.getByTestId("rail-selection")).toHaveTextContent("1 selected · tick one more file for a batch");
    fireEvent.click(screen.getByRole("checkbox", { name: "Select b.xyz for a batch" }));
    expect(screen.getByTestId("rail-selection")).toHaveTextContent("2 selected");
    expect(screen.getByRole("link", { name: "Set up the batch" }).getAttribute("href")).toMatch(/^\/f\/f[12]\?stage=3$/);
    fireEvent.click(screen.getByRole("button", { name: "Clear" }));
    expect(screen.queryByTestId("rail-selection")).toBeNull();
  });
});
