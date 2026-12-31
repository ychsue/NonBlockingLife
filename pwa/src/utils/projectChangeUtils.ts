import type { ApplyChangeParams } from "../db/changeLog";

export function consolidateProjectChanges(
  changes: ApplyChangeParams[],
): ApplyChangeParams[] {
  const groups = new Map<string, ApplyChangeParams[]>();
  for (const change of changes) {
    const group = groups.get(change.recordId) ?? [];
    group.push(change);
    groups.set(change.recordId, group);
  }

  return Array.from(groups.values())
    .map((group) => {
      const first = group[0];
      const last = group[group.length - 1];
      if (last.op === "delete") return first.op === "add" ? null : last;

      return group.reduce(
        (change, next) => ({
          ...change,
          ...next,
          patch: {
            ...(change.patch ?? {}),
            ...(next.patch ?? {}),
          },
          op:
            first.op === "add" && next.op !== "delete" ? "add" : next.op,
        }),
        { ...first, patch: { ...(first.patch ?? {}) } },
      );
    })
    .filter((change): change is ApplyChangeParams => change !== null);
}
