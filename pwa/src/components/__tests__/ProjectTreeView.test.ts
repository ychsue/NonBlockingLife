import { describe, expect, it } from "vitest";
import type { ApplyChangeParams } from "../../db/changeLog";
import { consolidateProjectChanges } from "../../utils/projectChangeUtils";

function change(
  op: ApplyChangeParams["op"],
  patch: Record<string, unknown>,
): ApplyChangeParams {
  return {
    table: "projects",
    recordId: "project-1",
    op,
    patch,
    clientId: "test",
  };
}

describe("consolidateProjectChanges", () => {
  it("keeps every update inside patch", () => {
    const result = consolidateProjectChanges([
      change("update", { parentId: "parent-1" }),
      change("update", { name: "Updated", color: "#fff" }),
    ]);

    expect(result).toEqual([
      expect.objectContaining({
        op: "update",
        patch: {
          parentId: "parent-1",
          name: "Updated",
          color: "#fff",
        },
      }),
    ]);
  });

  it("merges edits into a newly added project", () => {
    const result = consolidateProjectChanges([
      change("add", { id: "project-1", name: "New" }),
      change("update", { parentId: "parent-1" }),
      change("update", { name: "Renamed" }),
    ]);

    expect(result[0]).toMatchObject({
      op: "add",
      patch: {
        id: "project-1",
        name: "Renamed",
        parentId: "parent-1",
      },
    });
  });

  it("removes a project that was added then deleted in the same edit", () => {
    expect(
      consolidateProjectChanges([
        change("add", { id: "project-1" }),
        change("delete", {}),
      ]),
    ).toEqual([]);
  });

  it("preserves delete for an existing project", () => {
    expect(
      consolidateProjectChanges([
        change("update", { name: "Updated" }),
        change("delete", {}),
      ])[0].op,
    ).toBe("delete");
  });
});
