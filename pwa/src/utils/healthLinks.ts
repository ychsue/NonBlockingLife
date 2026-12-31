import type { HealthEpisode } from "../db/schema";
import { parseTaskUrls, type ParsedTaskUrls } from "./taskUrlUtils";
import { getT } from "../i18n";

function noLinksMessage(): string {
  return getT({
    "zh-TW": { noLinks: "沒有可開啟的連結" },
    en: { noLinks: "No links can be opened" },
    ja: { noLinks: "開けるリンクがありません" },
  })("noLinks");
}

export function parseHealthLinks(value: string): ParsedTaskUrls {
  const parsed = parseTaskUrls(value);
  if (parsed.isMarkdown) return parsed;

  const lines = value.split(/\r?\n/).map((line) => line.trim()).filter(Boolean);
  if (lines.length <= 1) return parsed;

  const parts = lines.map(parseTaskUrls);
  return {
    links: parts.flatMap((part) => part.links),
    issues: parts.flatMap((part) => part.issues),
    isMarkdown: false,
  };
}

export function validateHealthUrls(urls?: string[]): string[] | undefined {
  const value = (urls ?? []).join("\n").trim();
  if (!value) return undefined;
  const parsed = parseHealthLinks(value);
  if (parsed.issues.length) throw new Error(parsed.issues.join("\n"));
  if (!parsed.links.length) throw new Error(noLinksMessage());
  return parsed.isMarkdown
    ? [value]
    : value.split(/\r?\n/).map((line) => line.trim()).filter(Boolean);
}

export function mergeHealthUrls(existing?: string[], additions?: string[]): string[] | undefined {
  const added = validateHealthUrls(additions);
  if (!added) return existing;
  const groups = [...(existing ?? []), ...added];
  if (!groups.some((group) => parseHealthLinks(group).isMarkdown)) return groups;
  return [groups.map((group) => {
    const parsed = parseHealthLinks(group);
    if (parsed.issues.length) throw new Error(parsed.issues.join("\n"));
    if (group.trim() && !parsed.links.length) throw new Error(noLinksMessage());
    if (parsed.isMarkdown) return group;
    return parsed.links.map(({ href }) =>
      `[${href.replace(/\[/g, "%5B").replace(/\]/g, "%5D").replace(/\\/g, "%5C")}](${href.replace(/[\\()]/g, "\\$&")})`,
    ).join("\n");
  }).join("\n")];
}

export function recentHealthSuggestions(
  episodes: HealthEpisode[],
  defaults = ["頭痛", "肚子痛", "喉嚨痛", "疲倦"],
): string[] {
  const suggestions: string[] = [];
  const seen = new Set<string>();
  const recent = [...episodes].sort(
    (left, right) => right.createdAt - left.createdAt,
  );
  for (const value of [
    ...recent.map((episode) => episode.name),
    ...defaults,
  ]) {
    const name = value.trim();
    const key = name.toLocaleLowerCase();
    if (name && !seen.has(key)) {
      suggestions.push(name);
      seen.add(key);
    }
    if (suggestions.length === 5) break;
  }
  return suggestions;
}
