import { useAppStore } from "../store/appStore";
import { SheetName } from "../hooks/useUrlAction";
import { useProductTourContext } from "./tour/ProductTourContext";
import { useScrollendThenResize } from "../hooks/useScrollendThenResize";
import { useHealthText } from "./health/healthText";

type AllPages = SheetName | "selection_cache" | "log" | "guide" | "macro";

const TABS: { sheet: AllPages; label: string; icon: string }[] = [
  { sheet: "inbox", label: "Inbox", icon: "📭" },
  { sheet: "selection_cache", label: "Candidates", icon: "🎯" },
  { sheet: "task_pool", label: "Task Pool", icon: "📋" },
  { sheet: "scheduled", label: "Scheduled", icon: "📅" },
  { sheet: "micro_tasks", label: "Micro Tasks", icon: "✓" },
  { sheet: "log", label: "Log", icon: "🧾" },
  { sheet: "resource", label: "Resources", icon: "📚" },
  { sheet: "macro", label: "Macros", icon: "🧩" },
  { sheet: "guide", label: "Guide", icon: "📘" },
  { sheet: "health", label: "不舒服", icon: "🩺" },
];

// sheet name of experimental features that are not yet fully released to users
const EXPERIMENTAL_TABS: string[] = ["macro", "debug"];

export function TabNavigation() {
  const tHealth = useHealthText();
  const currentSheet = useAppStore((state) => state.currentSheet);
  const setCurrentSheet = useAppStore((state) => state.setCurrentSheet);
  const experimentalFeaturesEnabled = useAppStore(
    (state) => state.experimentalFeaturesEnabled,
  );
  const { activeStep, isRunning, nextStep } = useProductTourContext();

  useScrollendThenResize("#tab-navigation", isRunning);

  const handleTabSelect = (sheet: AllPages) => {
    setCurrentSheet(sheet);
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

  return (
    <nav className="border-b border-gray-200 bg-white sticky top-0 z-10">
      <div className="flex gap-1 px-4 py-2 overflow-x-auto" id="tab-navigation">
        {TABS.filter(
          ({ sheet }) =>
            !EXPERIMENTAL_TABS.includes(sheet) || experimentalFeaturesEnabled,
        ).map(({ sheet, label, icon }) => (
          <button
            key={sheet}
            onClick={() => handleTabSelect(sheet)}
            data-tour={
              sheet === "selection_cache"
                ? "selection-cache-tab"
                : sheet === "scheduled"
                  ? "scheduled-tab"
                  : sheet === "guide"
                    ? "guide-tab"
                    : undefined
            }
            className={`px-3 py-2 text-sm whitespace-nowrap rounded-t-md border-b-2 transition-colors ${
              currentSheet === sheet
                ? "border-blue-500 text-blue-600 bg-blue-50"
                : "border-transparent text-gray-600 hover:text-gray-800"
            }`}
          >
            <span className="mr-1">{icon}</span>
            {sheet === "health" ? tHealth("health") : label}
          </button>
        ))}
      </div>
    </nav>
  );
}
