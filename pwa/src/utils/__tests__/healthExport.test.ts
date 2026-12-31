import { describe, expect, it } from "vitest";
import { buildHealthEpisodeMarkdown } from "../healthExport";

describe("buildHealthEpisodeMarkdown", () => {
  const episode = {
    id: "episode-1",
    name: "頭痛 | 偏右",
    kind: "health" as const,
    status: "resolved" as const,
    startedAt: Date.UTC(2026, 11, 30, 1),
    endedAt: Date.UTC(2026, 11, 30, 7),
    createdAt: Date.UTC(2026, 11, 30, 1),
    updatedAt: Date.UTC(2026, 11, 30, 7),
    projectIds: ["project-1"],
  };
  const observations = [
    {
      id: "observation-2",
      targetType: "episode" as const,
      targetId: "episode-1",
      kind: "health" as const,
      occurredAt: Date.UTC(2026, 11, 30, 7),
      createdAt: Date.UTC(2026, 11, 30, 7),
      updatedAt: Date.UTC(2026, 11, 30, 7),
      trend: "resolved" as const,
      statusTransition: "resolved" as const,
    },
    {
      id: "observation-1",
      targetType: "episode" as const,
      targetId: "episode-1",
      kind: "health" as const,
      occurredAt: Date.UTC(2026, 11, 30, 1),
      createdAt: Date.UTC(2026, 11, 30, 1),
      updatedAt: Date.UTC(2026, 11, 30, 1),
      score: 6,
      note: "右側\n服藥後較好",
      projectIds: ["project-1"],
    },
  ];

  it("renders a stable timeline and escapes table content", () => {
    const markdown = buildHealthEpisodeMarkdown(episode, observations, {
      exportedAt: Date.UTC(2026, 11, 30, 8),
      doctorNote: "想確認是否需要影像檢查。",
    });

    expect(markdown).toContain("# 頭痛 \\| 偏右");
    expect(markdown).toContain("右側<br>服藥後較好");
    const timeline = markdown.slice(markdown.indexOf("## 時間軸"));
    expect(timeline.indexOf("6/10")).toBeLessThan(
      timeline.indexOf("| 已結束 |"),
    );
    expect(markdown).toContain("## 給醫師的說明");
    expect(markdown).not.toContain("Project：");
    expect(markdown).toContain("並非醫療診斷");
  });

  it("includes project names only when requested", () => {
    const markdown = buildHealthEpisodeMarkdown(episode, observations, {
      includeProjects: true,
      projects: [
        {
          id: "project-1",
          name: "健康",
          updatedAt: 1,
        },
      ],
    });

    expect(markdown).toContain("Project：健康");
    expect(markdown).toContain("| Project |");
  });

  it("exports timeline headings in the selected language", () => {
    expect(buildHealthEpisodeMarkdown(episode, observations, { locale: "en" })).toContain("## Timeline");
    expect(buildHealthEpisodeMarkdown(episode, observations, { locale: "ja" })).toContain("## タイムライン");
  });

  it("includes structured URLs only when explicitly requested", () => {
    const linkedEpisode = { ...episode, urls: ["https://example.com/episode"] };
    const linkedObservations = [
      { ...observations[0], urls: ["https://example.com/image.png"] },
    ];
    const normal = buildHealthEpisodeMarkdown(linkedEpisode, linkedObservations);
    expect(normal).not.toContain("https://example.com/");
    const withLinks = buildHealthEpisodeMarkdown(linkedEpisode, linkedObservations, { includeUrls: true });
    expect(withLinks).toContain("https://example.com/episode");
    expect(withLinks).toContain("https://example.com/image.png");
  });
});
