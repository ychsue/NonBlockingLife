import { describe, expect, test } from "vitest";
import {
  readLifeGoalText,
  shouldShowStopWarning,
} from "../stopWarning";

describe("stopWarning", () => {
  test("warns for a low-score stop item", () => {
    expect(
      shouldShowStopWarning({
        taskId: "T1",
        title: "⛔ 玩遊戲",
        score: 9.9,
      }),
    ).toBe(true);
  });

  test("does not warn when the score reaches the threshold", () => {
    expect(
      shouldShowStopWarning({
        taskId: "T1",
        title: "⛔ 玩遊戲",
        score: 10,
      }),
    ).toBe(false);
  });

  test("does not warn for a normal low-score item", () => {
    expect(
      shouldShowStopWarning({
        taskId: "T1",
        title: "閱讀",
        score: 0,
      }),
    ).toBe(false);
  });

  test("reads current and legacy life-goal formats", () => {
    expect(readLifeGoalText({ version: 1, text: "保持規律" })).toBe("保持規律");
    expect(readLifeGoalText("舊格式目標")).toBe("舊格式目標");
    expect(readLifeGoalText(undefined)).toBe("");
  });
});
