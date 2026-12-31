import { useEffect, useRef, useState } from "react";
import { useAppStore } from "../store/appStore";
import { SheetName } from "../hooks/useUrlAction";
import { useProductTourContext } from "./tour/ProductTourContext";
import { useScrollendThenResize } from "../hooks/useScrollendThenResize";
import { useHealthText } from "./health/healthText";

export type AllPages =
  | SheetName
  | "selection_cache"
  | "log"
  | "guide"
  | "macro";

type TabCategory = "daily" | "records" | "health" | "tools";

export type TabDefinition = {
  sheet: AllPages;
  label: string;
  icon: string;
  category: TabCategory;
};

export const PINNED_TABS_STORAGE_KEY = "nbl_pinned_tabs";
export const DEFAULT_PINNED_TABS: AllPages[] = [
  "inbox",
  "selection_cache",
  "scheduled",
  "health",
];

export const TABS: TabDefinition[] = [
  { sheet: "inbox", label: "Inbox", icon: "📭", category: "daily" },
  {
    sheet: "selection_cache",
    label: "Candidates",
    icon: "🎯",
    category: "daily",
  },
  { sheet: "health", label: "不舒服", icon: "🩺", category: "health" },
  { sheet: "task_pool", label: "Task Pool", icon: "📋", category: "daily" },
  { sheet: "scheduled", label: "Scheduled", icon: "📅", category: "daily" },
  {
    sheet: "micro_tasks",
    label: "Micro Tasks",
    icon: "✔️",
    category: "daily",
  },
  { sheet: "log", label: "Log", icon: "🧾", category: "records" },
  {
    sheet: "resource",
    label: "Resources",
    icon: "📚",
    category: "records",
  },
  { sheet: "macro", label: "Macros", icon: "🧩", category: "tools" },
  { sheet: "guide", label: "Guide", icon: "📘", category: "tools" },
];

const CATEGORY_LABELS: Record<TabCategory, string> = {
  daily: "Daily activity",
  records: "Records & resources",
  health: "Health",
  tools: "Tools & help",
};

const EXPERIMENTAL_TABS: AllPages[] = ["macro"];

function readPinnedTabs(): AllPages[] {
  if (typeof window === "undefined") return [...DEFAULT_PINNED_TABS];

  const stored = window.localStorage.getItem(PINNED_TABS_STORAGE_KEY);
  if (!stored) return [...DEFAULT_PINNED_TABS];

  try {
    return parsePinnedTabs(stored);
  } catch (error) {
    console.warn("Invalid pinned tab preferences; using defaults.", error);
    return [...DEFAULT_PINNED_TABS];
  }
}

export function parsePinnedTabs(value: string): AllPages[] {
  const parsed: unknown = JSON.parse(value);
  if (!Array.isArray(parsed)) {
    throw new Error("Pinned tabs must be an array.");
  }

  const validSheets = new Set(TABS.map(({ sheet }) => sheet));
  const pinnedTabs = parsed.filter(
    (sheet): sheet is AllPages =>
      typeof sheet === "string" && validSheets.has(sheet as AllPages),
  );

  return Array.from(new Set(pinnedTabs));
}

export function getVisibleTabs(
  availableTabs: TabDefinition[],
  pinnedTabs: AllPages[],
  currentSheet: AllPages | "debug",
  isTourRunning: boolean,
): TabDefinition[] {
  if (isTourRunning) return availableTabs;

  const pinned = new Set(pinnedTabs);
  return availableTabs.filter(
    ({ sheet }) => pinned.has(sheet) || sheet === currentSheet,
  );
}

export function TabNavigation() {
  const tHealth = useHealthText();
  const currentSheet = useAppStore((state) => state.currentSheet);
  const setCurrentSheet = useAppStore((state) => state.setCurrentSheet);
  const experimentalFeaturesEnabled = useAppStore(
    (state) => state.experimentalFeaturesEnabled,
  );
  const { activeStep, isRunning, nextStep } = useProductTourContext();
  const [pinnedTabs, setPinnedTabs] = useState<AllPages[]>(readPinnedTabs);
  const [showMore, setShowMore] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useScrollendThenResize("#tab-navigation", isRunning);

  useEffect(() => {
    if (isRunning) setShowMore(false);
  }, [isRunning]);

  useEffect(() => {
    if (!showMore) return;

    const handlePointerDown = (event: PointerEvent) => {
      if (
        event.target instanceof Node &&
        !menuRef.current?.contains(event.target)
      ) {
        setShowMore(false);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setShowMore(false);
    };

    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [showMore]);

  const availableTabs = TABS.filter(
    ({ sheet }) =>
      !EXPERIMENTAL_TABS.includes(sheet) || experimentalFeaturesEnabled,
  );
  const visibleTabs = getVisibleTabs(
    availableTabs,
    pinnedTabs,
    currentSheet,
    isRunning,
  );

  const handleTabSelect = (sheet: AllPages) => {
    setCurrentSheet(sheet);
    setShowMore(false);
    if (
      isRunning &&
      ((sheet === "selection_cache" &&
        activeStep?.id === "android-selection-cache") ||
        (sheet === "scheduled" && activeStep?.id === "open-scheduled") ||
        (sheet === "guide" && activeStep?.id === "open-guide"))
    ) {
      nextStep();
    }
  };

  const togglePinnedTab = (sheet: AllPages) => {
    setPinnedTabs((current) => {
      const next = current.includes(sheet)
        ? current.filter((entry) => entry !== sheet)
        : [...current, sheet];

      try {
        window.localStorage.setItem(
          PINNED_TABS_STORAGE_KEY,
          JSON.stringify(next),
        );
      } catch (error) {
        console.warn("Unable to save pinned tab preferences.", error);
      }
      return next;
    });
  };

  const tabLabel = (tab: TabDefinition) =>
    tab.sheet === "health" ? tHealth("health") : tab.label;

  return (
    <nav
      className="border-b border-gray-200 bg-white sticky top-0 z-10 relative"
      ref={menuRef}
    >
      <div className="flex gap-1 pl-4 pr-0 py-2 overflow-x-auto" id="tab-navigation">
        {visibleTabs.map((tab) => (
          <button
            key={tab.sheet}
            onClick={() => handleTabSelect(tab.sheet)}
            data-tour={
              tab.sheet === "selection_cache"
                ? "selection-cache-tab"
                : tab.sheet === "scheduled"
                  ? "scheduled-tab"
                  : tab.sheet === "guide"
                    ? "guide-tab"
                    : undefined
            }
            aria-current={currentSheet === tab.sheet ? "page" : undefined}
            className={`px-3 py-2 text-sm whitespace-nowrap rounded-t-md border-b-2 transition-colors ${
              currentSheet === tab.sheet
                ? "border-blue-500 text-blue-600 bg-blue-50"
                : "border-transparent text-gray-600 hover:text-gray-800"
            }`}
          >
            <span className="mr-1">{tab.icon}</span>
            {tabLabel(tab)}
          </button>
        ))}

        {!isRunning && (
          <button
            type="button"
            onClick={() => setShowMore((value) => !value)}
            aria-expanded={showMore}
            aria-haspopup="menu"
            className={`sticky right-0 shrink-0 bg-white px-3 py-2 text-sm whitespace-nowrap rounded-t-md border-b-2 transition-colors shadow-[-6px_0_8px_rgba(255,255,255,0.9)] ${
              showMore
                ? "border-blue-500 text-blue-600 bg-blue-50"
                : "border-transparent text-gray-600 hover:text-gray-800"
            }`}
          >
            <span className="mr-1">⋯</span>
            More
          </button>
        )}
      </div>

      {!isRunning && showMore && (
        <div
          role="menu"
          aria-label="All pages"
          className="absolute left-3 right-3 top-full z-30 max-h-[70vh] overflow-y-auto rounded-lg border border-gray-200 bg-white p-3 shadow-xl sm:left-auto sm:right-4 sm:w-80"
        >
          {(Object.keys(CATEGORY_LABELS) as TabCategory[]).map((category) => {
            const tabs = availableTabs.filter(
              (tab) => tab.category === category,
            );
            if (tabs.length === 0) return null;

            return (
              <section key={category} className="mb-3 last:mb-0">
                <h2 className="px-2 pb-1 text-xs font-semibold uppercase tracking-wide text-gray-500">
                  {CATEGORY_LABELS[category]}
                </h2>
                <div className="space-y-1">
                  {tabs.map((tab) => {
                    const isPinned = pinnedTabs.includes(tab.sheet);
                    const label = tabLabel(tab);
                    return (
                      <div
                        key={tab.sheet}
                        className="flex items-center rounded-md hover:bg-gray-50"
                      >
                        <button
                          type="button"
                          role="menuitem"
                          onClick={() => handleTabSelect(tab.sheet)}
                          className={`min-w-0 flex-1 rounded-md px-2 py-2 text-left text-sm ${
                            currentSheet === tab.sheet
                              ? "bg-blue-50 font-medium text-blue-700"
                              : "text-gray-700"
                          }`}
                        >
                          <span className="mr-2">{tab.icon}</span>
                          {label}
                        </button>
                        <button
                          type="button"
                          role="menuitemcheckbox"
                          aria-checked={isPinned}
                          aria-label={
                            isPinned ? `Unpin ${label}` : `Pin ${label}`
                          }
                          title={isPinned ? "Unpin tab" : "Pin tab"}
                          onClick={() => togglePinnedTab(tab.sheet)}
                          className={`rounded p-2 text-base ${
                            isPinned
                              ? "text-blue-600"
                              : "text-gray-400 hover:text-gray-700"
                          }`}
                        >
                          {isPinned ? "📌" : "◇"}
                        </button>
                      </div>
                    );
                  })}
                </div>
              </section>
            );
          })}
        </div>
      )}
    </nav>
  );
}
