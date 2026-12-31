import "fake-indexeddb/auto";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { db } from "../../db/schema";
import { useAppStore } from "../../store/appStore";
import { createHealthInboxItem, createHealthTask } from "../healthTask";
import { openTaskUrl, parseTaskUrls } from "../taskUrlUtils";
import { interruptTask, startTask } from "../taskFlow";

describe("health episode tasks", () => {
  beforeEach(async () => {
    useAppStore.setState({ locale: "zh-TW" });
    await db.open();
    await db.episodes.add({
      id: "ep(1)",
      name: "頭痛",
      kind: "health",
      status: "active",
      startedAt: 1,
      createdAt: 1,
      updatedAt: 1,
    });
  });
  afterEach(async () => {
    db.close();
    await db.delete();
  });

  it("creates a pending task with an encoded link and does not start it", async () => {
    const task = await createHealthTask("ep(1)", "追蹤", "Task_Pool");
    const saved = await db.task_pool.get(task.taskId);
    expect(saved?.status).toBe("PENDING");
    expect(await db.dashboard.count()).toBe(0);
    expect(parseTaskUrls(saved?.url).links).toEqual([{
      label: "查看健康紀錄",
      href: "?sheet=health&action=navigate&view=detail&episodeId=ep%281%29",
    }]);
  });

  it("adds an Inbox thought with a return link without interrupting the running task", async () => {
    await db.dashboard.add({
      taskId: "running",
      title: "目前任務",
      source: "Task_Pool",
      startAt: 1,
      systemStatus: "DOING",
    });
    const item = await createHealthInboxItem("ep(1)", "  記下想法  ");
    const saved = await db.inbox.get(item.taskId);
    expect(saved).toMatchObject({
      title: "記下想法",
      url: "[查看健康紀錄](?sheet=health&action=navigate&view=detail&episodeId=ep%281%29)",
    });
    expect(saved?.receivedAt).toEqual(expect.any(Number));
    expect(await db.dashboard.toArray()).toMatchObject([{ taskId: "running" }]);
    expect(await db.task_pool.count()).toBe(0);
    expect(await db.micro_tasks.count()).toBe(0);
    await openTaskUrl(saved?.url);
    expect(useAppStore.getState().healthUrlContext).toEqual({ view: "detail", episodeId: "ep(1)" });
  });

  it("opens the task link in the current app and retains the running task", async () => {
    const task = await createHealthTask("ep(1)", "追蹤", "Micro_Tasks");
    await db.dashboard.add({
      taskId: task.taskId,
      title: task.title,
      source: "Micro_Tasks",
      startAt: 1,
      systemStatus: "DOING",
    });
    await openTaskUrl(task.url);
    expect(useAppStore.getState().currentSheet).toBe("health");
    expect(useAppStore.getState().healthUrlContext).toEqual({ view: "detail", episodeId: "ep(1)" });
    expect(await db.dashboard.count()).toBe(1);
  });

  it("falls back to overview with a warning if the record is unavailable", async () => {
    const task = await createHealthTask("missing", "追蹤", "Task_Pool");
    await openTaskUrl(task.url);
    expect(useAppStore.getState().healthUrlContext).toEqual({ view: "overview" });
    expect(useAppStore.getState().globalToast?.message).toContain("找不到");
  });

  it("uses the current language for newly created links and missing-record warnings", async () => {
    useAppStore.setState({ locale: "en" });
    const task = await createHealthTask("missing", "Follow up", "Task_Pool");
    expect(parseTaskUrls(task.url).links[0].label).toBe("View health record");
    await openTaskUrl(task.url);
    expect(useAppStore.getState().globalToast?.message).toContain("not found");
  });

  it("switches from a running task only when explicitly interrupted", async () => {
    const oldTask = await createHealthTask("ep(1)", "原任務", "Task_Pool");
    const nextTask = await createHealthTask("ep(1)", "追蹤", "Micro_Tasks");
    await db.task_pool.update(oldTask.taskId, { focusTime: 0 });
    await db.micro_tasks.update(nextTask.taskId, { focusTime: 0 });
    expect((await startTask(oldTask, "")).status).toBe("success");
    expect((await db.dashboard.toArray())[0].taskId).toBe(oldTask.taskId);
    expect((await interruptTask("", nextTask)).status).toBe("success");
    expect((await db.dashboard.toArray())[0]).toMatchObject({
      taskId: nextTask.taskId,
      url: nextTask.url,
    });
  });
});
