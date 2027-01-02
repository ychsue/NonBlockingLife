import "fake-indexeddb/auto";
import { beforeEach, afterEach, describe, expect, it } from "vitest";
import { applyChange } from "../changeLog.js";
import {
  addHealthObservation,
  compareHealthObservations,
  createHealthEpisode,
  deleteHealthEpisode,
  deleteHealthObservation,
  findActiveEpisodesByName,
  getEpisodeObservations,
  getHealthEpisodeSummaries,
  updateHealthEpisodeName,
  updateHealthEpisodeProjects,
  updateHealthEpisodeUrls,
  updateHealthObservation,
  updateHealthObservationUrls,
} from "../health.js";
import { db } from "../schema.js";
import { SYNC_TABLES } from "../../utils/syncUtils.js";
import { parseHealthLinks } from "../../utils/healthLinks.js";

describe("health phase 0 data", () => {
  beforeEach(async () => {
    await db.open();
  });

  afterEach(async () => {
    db.close();
    await db.delete();
  });

  it("creates an episode and its first observation atomically", async () => {
    await createHealthEpisode({
      id: "episode-1",
      observationId: "observation-1",
      name: "頭痛",
      occurredAt: 1000,
      createdAt: 1100,
      score: 6,
    });

    expect(await db.episodes.get("episode-1")).toMatchObject({
      status: "active",
      startedAt: 1000,
    });
    expect(await db.observations.get("observation-1")).toMatchObject({
      targetId: "episode-1",
      score: 6,
    });
  });

  it("adds draft episode links alongside an observation without losing existing Markdown or plain links", async () => {
    await createHealthEpisode({
      id: "ep-links",
      observationId: "first",
      name: "頭痛",
      occurredAt: 1000,
      urls: ["https://example.com/old"],
    });
    await addHealthObservation({
      id: "second",
      episodeId: "ep-links",
      occurredAt: 2000,
      score: 7,
      note: "draft",
      urls: ["https://example.com/observation"],
      additionalEpisodeUrls: ["[Notion](https://example.com/new)"],
    });
    const episode = await db.episodes.get("ep-links");
    expect(parseHealthLinks((episode?.urls ?? []).join("\n")).links.map((link) => link.href)).toEqual([
      "https://example.com/old", "https://example.com/new",
    ]);
    expect(await db.observations.get("second")).toMatchObject({
      score: 7, note: "draft", urls: ["https://example.com/observation"],
    });
  });

  it("rolls back added episode links when the observation cannot be saved", async () => {
    await createHealthEpisode({
      id: "ep-links",
      observationId: "first",
      name: "頭痛",
      occurredAt: 1000,
      urls: ["https://example.com/old"],
    });
    await expect(addHealthObservation({
      id: "first",
      episodeId: "ep-links",
      occurredAt: 2000,
      additionalEpisodeUrls: ["https://example.com/new"],
    })).rejects.toThrow();
    expect((await db.episodes.get("ep-links"))?.urls).toEqual(["https://example.com/old"]);
    await expect(addHealthObservation({
      id: "invalid",
      episodeId: "ep-links",
      occurredAt: 2000,
      additionalEpisodeUrls: ["[unsafe](javascript:alert(1))"],
    })).rejects.toThrow();
    expect(await db.observations.get("invalid")).toBeUndefined();
  });

  it("rolls back the episode if its observation cannot be inserted", async () => {
    await db.observations.add({
      id: "duplicate-observation",
      targetType: "episode",
      targetId: "another-episode",
      kind: "health",
      occurredAt: 1000,
      createdAt: 1000,
      updatedAt: 1000,
    });

    await expect(
      createHealthEpisode({
        id: "rolled-back-episode",
        observationId: "duplicate-observation",
        name: "頭痛",
        occurredAt: 2000,
        createdAt: 2100,
      }),
    ).rejects.toThrow();

    expect(await db.episodes.get("rolled-back-episode")).toBeUndefined();
  });

  it("sorts by occurredAt, createdAt, then id", async () => {
    const items = [
      {
        id: "b",
        targetType: "episode" as const,
        targetId: "episode-1",
        kind: "health" as const,
        occurredAt: 1000,
        createdAt: 2000,
        updatedAt: 2000,
      },
      {
        id: "a",
        targetType: "episode" as const,
        targetId: "episode-1",
        kind: "health" as const,
        occurredAt: 1000,
        createdAt: 2000,
        updatedAt: 2000,
      },
      {
        id: "late-write",
        targetType: "episode" as const,
        targetId: "episode-1",
        kind: "health" as const,
        occurredAt: 900,
        createdAt: 3000,
        updatedAt: 3000,
      },
    ];

    expect(items.sort(compareHealthObservations).map((item) => item.id)).toEqual(
      ["late-write", "a", "b"],
    );
  });

  it("stores resolve and reopen transitions with episode status atomically", async () => {
    await createHealthEpisode({
      id: "episode-1",
      observationId: "observation-1",
      name: "頭痛",
      occurredAt: 1000,
      createdAt: 1000,
    });
    await addHealthObservation({
      id: "observation-resolved",
      episodeId: "episode-1",
      occurredAt: 2000,
      createdAt: 2000,
      trend: "resolved",
      statusTransition: "resolved",
    });

    expect(await db.episodes.get("episode-1")).toMatchObject({
      status: "resolved",
      endedAt: 2000,
    });

    await addHealthObservation({
      id: "observation-reopened",
      episodeId: "episode-1",
      occurredAt: 2100,
      createdAt: 2200,
      note: "誤按已結束",
      statusTransition: "reopened",
    });

    const reopenedEpisode = await db.episodes.get("episode-1");
    expect(reopenedEpisode?.status).toBe("active");
    expect(reopenedEpisode?.endedAt).toBeUndefined();
    expect(
      (await getEpisodeObservations("episode-1")).map(
        (item) => item.statusTransition,
      ),
    ).toEqual([undefined, "resolved", "reopened"]);
  });

  it("blocks observations after endedAt until the episode is reopened", async () => {
    await createHealthEpisode({
      id: "episode-1",
      observationId: "observation-1",
      name: "頭痛",
      occurredAt: 1000,
      createdAt: 1000,
    });
    await addHealthObservation({
      id: "observation-resolved",
      episodeId: "episode-1",
      occurredAt: 2000,
      createdAt: 2000,
      statusTransition: "resolved",
      trend: "resolved",
    });

    await expect(
      addHealthObservation({
        id: "invalid-observation",
        episodeId: "episode-1",
        occurredAt: 2500,
        createdAt: 3000,
      }),
    ).rejects.toThrow("observation occurred after episode ended");
  });

  it("rolls back an episode status update when transition history cannot be added", async () => {
    await createHealthEpisode({
      id: "episode-1",
      observationId: "observation-1",
      name: "頭痛",
      occurredAt: 1000,
      createdAt: 1000,
    });
    await db.observations.add({
      id: "duplicate-transition",
      targetType: "episode",
      targetId: "another-episode",
      kind: "health",
      occurredAt: 500,
      createdAt: 500,
      updatedAt: 500,
    });

    await expect(
      addHealthObservation({
        id: "duplicate-transition",
        episodeId: "episode-1",
        occurredAt: 2000,
        createdAt: 2000,
        statusTransition: "resolved",
        trend: "resolved",
      }),
    ).rejects.toThrow();

    const rolledBackEpisode = await db.episodes.get("episode-1");
    expect(rolledBackEpisode?.status).toBe("active");
    expect(rolledBackEpisode?.endedAt).toBeUndefined();
  });

  it("finds duplicate active names without merging them", async () => {
    for (const [id, observationId, startedAt] of [
      ["episode-1", "observation-1", 1000],
      ["episode-2", "observation-2", 2000],
    ] as const) {
      await createHealthEpisode({
        id,
        observationId,
        name: "頭痛",
        occurredAt: startedAt,
        createdAt: startedAt,
      });
    }

    expect(
      (await findActiveEpisodesByName(" 頭痛 ")).map((item) => item.id),
    ).toEqual(["episode-1", "episode-2"]);
  });

  it("supports id-primary-key writes without creating a sync change", async () => {
    await applyChange({
      table: "episodes",
      recordId: "episode-1",
      op: "add",
      patch: {
        name: "頭痛",
        kind: "health",
        status: "active",
        startedAt: 1000,
        createdAt: 1000,
      },
      clientId: "health-phase-0",
    });

    expect(await db.episodes.get("episode-1")).toMatchObject({
      name: "頭痛",
    });
    expect(await db.change_log.count()).toBe(0);
    expect(SYNC_TABLES).not.toContain("episodes");
    expect(SYNC_TABLES).not.toContain("observations");
  });

  it("keeps a zero score episode active", async () => {
    await createHealthEpisode({
      id: "episode-zero",
      observationId: "observation-zero",
      name: "疲倦",
      occurredAt: 1000,
      createdAt: 1000,
      score: 0,
    });

    expect(await db.episodes.get("episode-zero")).toMatchObject({
      status: "active",
    });
    expect(await db.observations.get("observation-zero")).toMatchObject({
      score: 0,
    });
  });

  it("returns overview summaries with the latest occurrence", async () => {
    await createHealthEpisode({
      id: "episode-1",
      observationId: "observation-1",
      name: "頭痛",
      occurredAt: 1000,
      createdAt: 1000,
      score: 6,
    });
    await addHealthObservation({
      id: "observation-backfill",
      episodeId: "episode-1",
      occurredAt: 1500,
      createdAt: 3000,
      score: 4,
    });

    const [summary] = await getHealthEpisodeSummaries();
    expect(summary.observationCount).toBe(2);
    expect(summary.latestObservation?.id).toBe("observation-backfill");
  });

  it("deletes an episode and only its attached observations atomically", async () => {
    await createHealthEpisode({
      id: "episode-delete",
      observationId: "observation-first",
      name: "頭痛",
      occurredAt: 1000,
      createdAt: 1000,
    });
    await addHealthObservation({
      id: "observation-second",
      episodeId: "episode-delete",
      occurredAt: 2000,
      createdAt: 2000,
    });
    await createHealthEpisode({
      id: "episode-keep",
      observationId: "observation-keep",
      name: "疲倦",
      occurredAt: 3000,
      createdAt: 3000,
    });

    await deleteHealthEpisode("episode-delete");

    expect(await db.episodes.get("episode-delete")).toBeUndefined();
    expect(await getEpisodeObservations("episode-delete")).toEqual([]);
    expect(await db.episodes.get("episode-keep")).toBeDefined();
    expect(await db.observations.get("observation-keep")).toBeDefined();
  });

  it("rejects deleting an episode that does not exist", async () => {
    await expect(deleteHealthEpisode("missing")).rejects.toThrow(
      "episode not found",
    );
  });

  it("deletes a regular observation without deleting its episode", async () => {
    await createHealthEpisode({
      id: "episode-1",
      observationId: "observation-first",
      name: "頭痛",
      occurredAt: 1000,
      createdAt: 1000,
    });
    await addHealthObservation({
      id: "observation-second",
      episodeId: "episode-1",
      occurredAt: 2000,
      createdAt: 2000,
    });

    await deleteHealthObservation("observation-second");

    expect(await db.observations.get("observation-second")).toBeUndefined();
    expect(await db.observations.get("observation-first")).toBeDefined();
    expect(await db.episodes.get("episode-1")).toBeDefined();
  });

  it("does not delete status-transition observations", async () => {
    await createHealthEpisode({
      id: "episode-1",
      observationId: "observation-first",
      name: "頭痛",
      occurredAt: 1000,
      createdAt: 1000,
    });
    await addHealthObservation({
      id: "observation-resolved",
      episodeId: "episode-1",
      occurredAt: 2000,
      createdAt: 2000,
      trend: "resolved",
      statusTransition: "resolved",
    });

    await expect(
      deleteHealthObservation("observation-resolved"),
    ).rejects.toThrow("status transition observations are read-only");
    expect(await db.observations.get("observation-resolved")).toBeDefined();
  });

  it("corrects names and regular observation fields", async () => {
    await createHealthEpisode({
      id: "episode-1",
      observationId: "observation-1",
      name: "頭同",
      occurredAt: 1000,
      createdAt: 1000,
      score: 6,
    });

    await updateHealthEpisodeName("episode-1", "頭痛");
    await updateHealthObservation("observation-1", {
      occurredAt: 1200,
      score: 3,
      note: "更正",
      trend: "better",
    });

    expect(await db.episodes.get("episode-1")).toMatchObject({
      name: "頭痛",
    });
    expect(await db.observations.get("observation-1")).toMatchObject({
      occurredAt: 1200,
      score: 3,
      note: "更正",
      trend: "better",
    });
  });

  it("does not edit status-transition history", async () => {
    await createHealthEpisode({
      id: "episode-1",
      observationId: "observation-1",
      name: "頭痛",
      occurredAt: 1000,
      createdAt: 1000,
    });
    await addHealthObservation({
      id: "observation-resolved",
      episodeId: "episode-1",
      occurredAt: 2000,
      createdAt: 2000,
      statusTransition: "resolved",
      trend: "resolved",
    });

    await expect(
      updateHealthObservation("observation-resolved", {
        occurredAt: 2100,
      }),
    ).rejects.toThrow("status transition observations are read-only");
  });

  it("changes future observation defaults without rewriting existing observations", async () => {
    await createHealthEpisode({
      id: "episode-1",
      observationId: "observation-1",
      name: "頭痛",
      occurredAt: 1000,
      createdAt: 1000,
      projectIds: ["project-a"],
    });

    await updateHealthEpisodeProjects("episode-1", [
      "project-b",
      "project-c",
    ]);

    expect(await db.episodes.get("episode-1")).toMatchObject({
      projectIds: ["project-b", "project-c"],
    });
    expect(await db.observations.get("observation-1")).toMatchObject({
      projectIds: ["project-a"],
    });
  });

  it("persists separate links and permits editing transition links without changing history", async () => {
      await createHealthEpisode({
        id: "episode-links",
        observationId: "first",
        name: "頭痛",
        occurredAt: 1000,
        urls: [" https://example.com/notion "],
        observationUrls: ["https://example.com/image.png"],
      });
      await addHealthObservation({
        id: "end",
        episodeId: "episode-links",
        occurredAt: 2000,
        statusTransition: "resolved",
        urls: ["https://example.com/end"],
      });
      await updateHealthEpisodeUrls("episode-links", ["https://example.com/updated"]);
      await updateHealthObservationUrls("end", ["https://example.com/new"]);
      expect((await db.episodes.get("episode-links"))?.urls).toEqual(["https://example.com/updated"]);
      expect((await db.observations.get("first"))?.urls).toEqual(["https://example.com/image.png"]);
      expect(await db.observations.get("end")).toMatchObject({
        statusTransition: "resolved",
        occurredAt: 2000,
        urls: ["https://example.com/new"],
      });
      await updateHealthObservation("first", { occurredAt: 1000 });
      expect((await db.observations.get("first"))?.urls).toEqual(["https://example.com/image.png"]);
      await updateHealthObservation("first", {
        occurredAt: 1000,
        urls: [],
      });
      expect((await db.observations.get("first"))?.urls).toBeUndefined();
    });

  it("rejects unsafe or invalid URLs without saving the episode", async () => {
      await expect(createHealthEpisode({
        id: "bad",
        observationId: "bad-observation",
        name: "頭痛",
        occurredAt: 1000,
        observationUrls: ["javascript:alert(1)"],
      })).rejects.toThrow();
      expect(await db.episodes.get("bad")).toBeUndefined();
      await expect(updateHealthEpisodeUrls("missing", ["javascript:alert(1)"])).rejects.toThrow();
    });

  it("retains Markdown links and surrounding text through creation and updates", async () => {
    const text = "[Yahoo](https://example.com)\n[Google](https://example.org)\n說明文字\n[紀錄](?sheet=health&action=navigate&view=detail&episodeId=episode-md)";
    await createHealthEpisode({
      id: "episode-md",
      observationId: "observation-md",
      name: "測試",
      occurredAt: 1000,
      urls: text.split("\n"),
      observationUrls: text.split("\n"),
    });
    expect((await db.episodes.get("episode-md"))?.urls?.join("\n")).toBe(text);
    expect((await db.observations.get("observation-md"))?.urls?.join("\n")).toBe(text);
    await updateHealthEpisodeUrls("episode-md", text.split("\n"));
    await updateHealthObservation("observation-md", { occurredAt: 1000, urls: text.split("\n") });
    expect((await db.episodes.get("episode-md"))?.urls?.join("\n")).toBe(text);
    expect((await db.observations.get("observation-md"))?.urls?.join("\n")).toBe(text);
  });
});
