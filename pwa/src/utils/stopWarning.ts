import { applyChange, db } from "../db/index";
import type { SelectionCacheItem } from "../db/schema";

export const LIFE_GOAL_SETTING_KEY = "life_goal";
export const STOP_WARNING_SCORE_THRESHOLD = 10;

interface LifeGoalSetting {
  version: 1;
  text: string;
}

export function shouldShowStopWarning(item: SelectionCacheItem): boolean {
  return (
    item.title?.includes("⛔") === true &&
    (item.score ?? 0) < STOP_WARNING_SCORE_THRESHOLD
  );
}

export function readLifeGoalText(value: unknown): string {
  if (typeof value === "string") return value;
  if (
    value &&
    typeof value === "object" &&
    "text" in value &&
    typeof value.text === "string"
  ) {
    return value.text;
  }
  return "";
}

export async function getLifeGoalText(): Promise<string> {
  const setting = await db.global_settings.get(LIFE_GOAL_SETTING_KEY);
  return readLifeGoalText(setting?.value);
}

export async function saveLifeGoalText(text: string): Promise<void> {
  const existing = await db.global_settings.get(LIFE_GOAL_SETTING_KEY);
  const value: LifeGoalSetting = { version: 1, text };

  await applyChange({
    table: "global_settings",
    recordId: LIFE_GOAL_SETTING_KEY,
    op: existing ? "put" : "add",
    patch: { key: LIFE_GOAL_SETTING_KEY, value },
    clientId: "dev-selection-cache",
  });
}

export async function getTaskWarningNote(
  item: SelectionCacheItem,
): Promise<string> {
  if (item.source === "Task_Pool") {
    return (await db.task_pool.get(item.taskId))?.note ?? "";
  }
  if (item.source === "Scheduled") {
    return (await db.scheduled.get(item.taskId))?.note ?? "";
  }
  if (item.source === "ICS_Event") {
    return (await db.ics_events.get(item.taskId))?.description ?? "";
  }
  return "";
}

export function canEditTaskWarningNote(item: SelectionCacheItem): boolean {
  return ["Task_Pool", "Scheduled", "ICS_Event"].includes(item.source ?? "");
}

export async function saveTaskWarningNote(
  item: SelectionCacheItem,
  note: string,
): Promise<void> {
  let table: "task_pool" | "scheduled" | "ics_events";
  let patch: Record<string, unknown>;

  if (item.source === "Task_Pool") {
    table = "task_pool";
    patch = { note };
  } else if (item.source === "Scheduled") {
    table = "scheduled";
    patch = { note };
  } else if (item.source === "ICS_Event") {
    table = "ics_events";
    patch = { description: note };
  } else {
    return;
  }

  await applyChange({
    table,
    recordId: item.taskId,
    op: "update",
    patch,
    clientId: "dev-selection-cache",
  });
}
