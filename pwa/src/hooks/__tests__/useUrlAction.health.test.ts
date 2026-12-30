import "fake-indexeddb/auto";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { db } from "../../db/schema.js";
import { executeUrlActionFromUrl } from "../useUrlAction.js";

describe("health URL actions", () => {
  beforeEach(async () => {
    await db.open();
    await db.projects.add({
      id: "project-health",
      name: "健康",
      updatedAt: 1000,
    });
    await db.episodes.add({
      id: "episode-1",
      name: "頭痛",
      kind: "health",
      status: "active",
      startedAt: 1000,
      createdAt: 1000,
      updatedAt: 1000,
    });
  });

  afterEach(async () => {
    db.close();
    await db.delete();
  });

  it("navigates to overview by default and ignores invalid project IDs", async () => {
    const onNavigate = vi.fn();

    await executeUrlActionFromUrl(
      "https://example.test/?sheet=health&action=navigate&projectId=missing",
      { onNavigate },
    );

    expect(onNavigate).toHaveBeenCalledWith("health", null, {
      view: "overview",
    });
  });

  it("supports detail links without requiring a project", async () => {
    const onNavigate = vi.fn();

    await executeUrlActionFromUrl(
      "https://example.test/?sheet=health&action=navigate&view=detail&episodeId=episode-1&projectId=project-health",
      { onNavigate },
    );

    expect(onNavigate).toHaveBeenCalledWith("health", null, {
      view: "detail",
      episodeId: "episode-1",
      projectId: "project-health",
    });
  });

  it("falls back invalid or unimplemented health actions to overview", async () => {
    const invalidDetailNavigate = vi.fn();
    const unknownActionNavigate = vi.fn();

    await executeUrlActionFromUrl(
      "https://example.test/?sheet=health&action=navigate&view=detail&episodeId=missing",
      { onNavigate: invalidDetailNavigate },
    );
    await executeUrlActionFromUrl(
      "https://example.test/?sheet=health&action=unimplemented",
      { onNavigate: unknownActionNavigate },
    );

    expect(invalidDetailNavigate).toHaveBeenCalledWith("health", null, {
      view: "overview",
    });
    expect(unknownActionNavigate).toHaveBeenCalledWith("health", null, {
      view: "overview",
    });
  });

  it("does not navigate arbitrary sheets", async () => {
    const onNavigate = vi.fn();

    await executeUrlActionFromUrl(
      "https://example.test/?sheet=unknown&action=navigate",
      { onNavigate },
    );

    expect(onNavigate).not.toHaveBeenCalled();
  });
});
