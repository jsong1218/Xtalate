import { afterEach, describe, expect, it, vi } from "vitest";
import {
  DRAWER_DEFAULT_WIDTH,
  clampWidth,
  drawerLabel,
  drawerStorageKey,
  parseDrawer,
  readStoredDrawer,
  writeStoredDrawer,
  conversionIdFrom,
} from "./drawerState";

afterEach(() => {
  vi.restoreAllMocks();
  window.sessionStorage.clear();
});

describe("parseDrawer", () => {
  it("accepts the four drawers and nothing else", () => {
    expect(parseDrawer("structure")).toBe("structure");
    expect(parseDrawer("raw")).toBe("raw");
    expect(parseDrawer("provenance")).toBe("provenance");
    expect(parseDrawer("analysis")).toBe("analysis");
    expect(parseDrawer("inspector")).toBeNull();
    expect(parseDrawer("")).toBeNull();
    expect(parseDrawer(null)).toBeNull();
  });

  it("labels each tab", () => {
    expect(drawerLabel("provenance")).toBe("Provenance");
  });
});

describe("clampWidth", () => {
  it("clamps into 320–720 and rounds", () => {
    expect(clampWidth(100)).toBe(320);
    expect(clampWidth(9000)).toBe(720);
    expect(clampWidth(401.6)).toBe(402);
    expect(clampWidth(Number.NaN)).toBe(DRAWER_DEFAULT_WIDTH);
  });
});

describe("stored drawer", () => {
  it("round-trips per file under the spec's key", () => {
    writeStoredDrawer("f1", { tab: "raw", width: 500 });
    expect(window.sessionStorage.getItem(drawerStorageKey("f1"))).toBe(
      JSON.stringify({ tab: "raw", width: 500 }),
    );
    expect(readStoredDrawer("f1")).toEqual({ tab: "raw", width: 500 });
    expect(readStoredDrawer("f2")).toBeNull();
  });

  it("keeps a closed drawer closed and clamps a stored width", () => {
    window.sessionStorage.setItem(drawerStorageKey("f1"), JSON.stringify({ tab: null, width: 5 }));
    expect(readStoredDrawer("f1")).toEqual({ tab: null, width: 320 });
  });

  it("ignores garbage instead of throwing", () => {
    window.sessionStorage.setItem(drawerStorageKey("f1"), "{not json");
    expect(readStoredDrawer("f1")).toBeNull();
    window.sessionStorage.setItem(drawerStorageKey("f1"), JSON.stringify({ tab: "bogus" }));
    expect(readStoredDrawer("f1")).toEqual({ tab: null, width: DRAWER_DEFAULT_WIDTH });
  });

  it("survives a blocked sessionStorage", () => {
    // A blocked store throws on access itself (a SecurityError in private modes).
    vi.spyOn(window, "sessionStorage", "get").mockImplementation(() => {
      throw new Error("blocked");
    });
    expect(() => writeStoredDrawer("f1", { tab: "raw", width: 400 })).not.toThrow();
    expect(readStoredDrawer("f1")).toBeNull();
  });
});

describe("conversionIdFrom", () => {
  it("reads the conversion from a report route, and only from one", () => {
    expect(conversionIdFrom("/f/file-1/report/conv-9")).toBe("conv-9");
    expect(conversionIdFrom("/f/file-1/report/conv%209")).toBe("conv 9");
    expect(conversionIdFrom("/f/file-1")).toBeNull();
    expect(conversionIdFrom("/f/file-1/report")).toBeNull();
    expect(conversionIdFrom("/history")).toBeNull();
    expect(conversionIdFrom(null)).toBeNull();
  });
});
