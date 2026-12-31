import dayjs from "dayjs";
import type {
  HealthEpisode,
  HealthObservation,
  ProjectItem,
} from "../db/schema";

export interface BuildHealthMarkdownOptions {
  doctorNote?: string;
  includeProjects?: boolean;
  includeUrls?: boolean;
  projects?: ProjectItem[];
  exportedAt?: number;
}

function escapeMarkdownCell(value: string): string {
  return value.replace(/\r?\n/g, "<br>").replace(/\|/g, "\\|");
}

function observationLabel(observation: HealthObservation): string {
  if (observation.statusTransition === "resolved") return "已結束";
  if (observation.statusTransition === "reopened") return "重新開啟";
  return (
    {
      worse: "變差",
      same: "差不多",
      better: "好轉",
      resolved: "已結束",
    } as const
  )[observation.trend ?? "same"];
}

function projectNames(
  ids: string[] | undefined,
  projects: ProjectItem[],
): string[] {
  const names = new Map(projects.map((project) => [project.id, project.name]));
  return (ids ?? []).map((id) => names.get(id) ?? id);
}

export function buildHealthEpisodeMarkdown(
  episode: HealthEpisode,
  observations: HealthObservation[],
  options: BuildHealthMarkdownOptions = {},
): string {
  const projects = options.projects ?? [];
  const exportedAt = options.exportedAt ?? Date.now();
  const lines = [
    `# ${escapeMarkdownCell(episode.name)}`,
    "",
    `- 狀態：${episode.status === "active" ? "Active" : "已結束"}`,
    `- 開始：${dayjs(episode.startedAt).format("YYYY/MM/DD HH:mm")}`,
  ];

  if (episode.endedAt !== undefined) {
    lines.push(`- 結束：${dayjs(episode.endedAt).format("YYYY/MM/DD HH:mm")}`);
  }
  if (options.includeProjects && episode.projectIds?.length) {
    lines.push(
      `- Project：${escapeMarkdownCell(projectNames(episode.projectIds, projects).join("、"))}`,
    );
  }
  if (options.includeUrls && episode.urls?.length) {
    lines.push(...episode.urls.flatMap((url) => url.split(/\r?\n/)).map((url) => `- 連結：${url}`));
  }
  lines.push(
    `- 匯出時間：${dayjs(exportedAt).format("YYYY/MM/DD HH:mm")}`,
  );

  const doctorNote = options.doctorNote?.trim();
  if (doctorNote) {
    lines.push("", "## 給醫師的說明", "", doctorNote);
  }

  lines.push(
    "",
    "## 時間軸",
    "",
    `| 實際發生時間 | 狀況 | 嚴重程度 | 備註 |${options.includeProjects ? " Project |" : ""}${options.includeUrls ? " 連結 |" : ""}`,
    `|---|---|---:|---|${options.includeProjects ? "---|" : ""}${options.includeUrls ? "---|" : ""}`,
  );

  const sortedObservations = [...observations].sort(
    (left, right) =>
      left.occurredAt - right.occurredAt ||
      left.createdAt - right.createdAt ||
      left.id.localeCompare(right.id),
  );
  for (const observation of sortedObservations) {
    const cells = [
      dayjs(observation.occurredAt).format("YYYY/MM/DD HH:mm"),
      observationLabel(observation),
      observation.score === undefined ? "未填" : `${observation.score}/10`,
      observation.note ?? "",
    ];
    if (options.includeProjects) {
      cells.push(projectNames(observation.projectIds, projects).join("、"));
    }
    if (options.includeUrls) {
      cells.push((observation.urls ?? []).join("\n"));
    }
    lines.push(`| ${cells.map(escapeMarkdownCell).join(" | ")} |`);
  }

  lines.push(
    "",
    "---",
    "",
    "此紀錄由使用者自行填寫，僅供就醫溝通參考，並非醫療診斷。",
    "",
  );
  return lines.join("\n");
}

export function downloadHealthMarkdown(
  episode: HealthEpisode,
  markdown: string,
): void {
  const fileName = `health-${sanitizeFileName(episode.name)}-${dayjs().format("YYYYMMDD")}.md`;
  const url = URL.createObjectURL(
    new Blob([markdown], { type: "text/markdown;charset=utf-8" }),
  );
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = fileName;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(url);
}

function sanitizeFileName(value: string): string {
  return (
    value
      .replace(/[<>:"/\\|?*\u0000-\u001f]/g, "-")
      .replace(/\s+/g, "-")
      .slice(0, 80) || "episode"
  );
}
