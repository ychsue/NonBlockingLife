import Utils from "../../../gas/src/Utils";
import { applyChange } from "../db";
import type { InboxItem, SelectionCacheItem } from "../db/schema";
import { healthEpisodeTaskUrl } from "./healthTaskLink";

export type HealthTaskTarget = "Task_Pool" | "Micro_Tasks";

export async function createHealthInboxItem(
  episodeId: string,
  title: string,
): Promise<InboxItem> {
  const taskTitle = title.trim();
  if (!taskTitle) throw new Error("請輸入名稱");
  const item: InboxItem = {
    taskId: Utils.generateId("I"),
    title: taskTitle,
    receivedAt: Date.now(),
    url: healthEpisodeTaskUrl(episodeId),
  };
  await applyChange({
    table: "inbox",
    recordId: item.taskId,
    op: "add",
    patch: { ...item },
    clientId: "health-episode-task",
  });
  return item;
}

export async function createHealthTask(
  episodeId: string,
  title: string,
  target: HealthTaskTarget,
): Promise<SelectionCacheItem> {
  const taskTitle = title.trim();
  if (!taskTitle) throw new Error("請輸入任務名稱");
  const taskId = Utils.generateId(target === "Task_Pool" ? "T" : "t");
  const candidate: SelectionCacheItem = {
    taskId,
    title: taskTitle,
    source: target,
    status: "PENDING",
    url: healthEpisodeTaskUrl(episodeId),
  };
  await applyChange({
    table: target === "Task_Pool" ? "task_pool" : "micro_tasks",
    recordId: taskId,
    op: "add",
    patch: { taskId, title: taskTitle, status: "PENDING", url: candidate.url },
    clientId: "health-episode-task",
  });
  return candidate;
}
