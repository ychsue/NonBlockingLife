import { describe, expect, it } from "vitest";
import {
  DEFAULT_PINNED_TABS,
  getVisibleTabs,
  parsePinnedTabs,
  TABS,
} from "./TabNavigation";

describe("TabNavigation", () => {
  it("shows only pinned tabs plus the current page in compact mode", () => {
    const tabs = getVisibleTabs(TABS, ["inbox", "scheduled"], "resource", false);

    expect(tabs.map(({ sheet }) => sheet)).toEqual([
      "inbox",
      "scheduled",
      "resource",
    ]);
  });

  it("expands every available tab while a product tour is running", () => {
    const tabs = getVisibleTabs(TABS, [], "guide", true);

    expect(tabs).toEqual(TABS);
  });

  it("validates and deduplicates stored pinned tabs", () => {
    expect(
      parsePinnedTabs('["inbox","missing","scheduled","inbox",42]'),
    ).toEqual(["inbox", "scheduled"]);
  });

  it("rejects stored preferences with the wrong shape", () => {
    expect(() => parsePinnedTabs('{"tab":"inbox"}')).toThrow(
      "Pinned tabs must be an array.",
    );
  });

  it("keeps the four planned default shortcuts", () => {
    expect(DEFAULT_PINNED_TABS).toEqual([
      "inbox",
      "selection_cache",
      "scheduled",
      "health",
    ]);
  });
});
