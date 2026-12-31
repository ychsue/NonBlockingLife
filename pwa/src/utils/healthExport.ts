import dayjs from "dayjs";
import type {
  HealthEpisode,
  HealthObservation,
  ProjectItem,
} from "../db/schema";
import type { SupportedLocale } from "../i18n";

export interface BuildHealthMarkdownOptions {
  doctorNote?: string;
  includeProjects?: boolean;
  includeUrls?: boolean;
  projects?: ProjectItem[];
  exportedAt?: number;
  locale?: SupportedLocale;
}

const labels = {
  "zh-TW": { status: "狀態", active: "Active", resolved: "已結束", start: "開始", end: "結束", link: "連結", exported: "匯出時間", doctor: "給醫師的說明", timeline: "時間軸", time: "實際發生時間", trend: "狀況", score: "嚴重程度", note: "備註", missing: "未填", reopened: "重新開啟", worse: "變差", same: "差不多", better: "好轉", disclaimer: "此紀錄由使用者自行填寫，僅供就醫溝通參考，並非醫療診斷。" },
  en: { status: "Status", active: "Active", resolved: "Resolved", start: "Started", end: "Ended", link: "Link", exported: "Exported", doctor: "Note for clinician", timeline: "Timeline", time: "Actual time", trend: "Trend", score: "Severity", note: "Note", missing: "Not recorded", reopened: "Reopened", worse: "Worse", same: "Same", better: "Better", disclaimer: "This record was entered by the user for communication with a clinician; it is not a medical diagnosis." },
  ja: { status: "状態", active: "進行中", resolved: "終了", start: "開始", end: "終了", link: "リンク", exported: "出力日時", doctor: "医師へのメモ", timeline: "タイムライン", time: "実際の時刻", trend: "状態", score: "重症度", note: "メモ", missing: "未記入", reopened: "再開", worse: "悪化", same: "変わらない", better: "改善", disclaimer: "この記録は利用者が入力した診療時の参考情報であり、医学的診断ではありません。" },
} as const;

function escapeMarkdownCell(value: string): string {
  return value.replace(/\r?\n/g, "<br>").replace(/\|/g, "\\|");
}

function observationLabel(observation: HealthObservation, label: typeof labels[SupportedLocale]): string {
  if (observation.statusTransition === "resolved") return label.resolved;
  if (observation.statusTransition === "reopened") return label.reopened;
  return label[observation.trend ?? "same"];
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
  const label = labels[options.locale ?? "zh-TW"];
  const exportedAt = options.exportedAt ?? Date.now();
  const lines = [
    `# ${escapeMarkdownCell(episode.name)}`,
    "",
    `- ${label.status}：${episode.status === "active" ? label.active : label.resolved}`,
    `- ${label.start}：${dayjs(episode.startedAt).format("YYYY/MM/DD HH:mm")}`,
  ];

  if (episode.endedAt !== undefined) {
    lines.push(`- ${label.end}：${dayjs(episode.endedAt).format("YYYY/MM/DD HH:mm")}`);
  }
  if (options.includeProjects && episode.projectIds?.length) {
    lines.push(
      `- Project：${escapeMarkdownCell(projectNames(episode.projectIds, projects).join("、"))}`,
    );
  }
  if (options.includeUrls && episode.urls?.length) {
    lines.push(...episode.urls.flatMap((url) => url.split(/\r?\n/)).map((url) => `- ${label.link}：${url}`));
  }
  lines.push(
    `- ${label.exported}：${dayjs(exportedAt).format("YYYY/MM/DD HH:mm")}`,
  );

  const doctorNote = options.doctorNote?.trim();
  if (doctorNote) {
    lines.push("", `## ${label.doctor}`, "", doctorNote);
  }

  lines.push(
    "",
    `## ${label.timeline}`,
    "",
    `| ${label.time} | ${label.trend} | ${label.score} | ${label.note} |${options.includeProjects ? " Project |" : ""}${options.includeUrls ? ` ${label.link} |` : ""}`,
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
      observationLabel(observation, label),
      observation.score === undefined ? label.missing : `${observation.score}/10`,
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
    label.disclaimer,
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
