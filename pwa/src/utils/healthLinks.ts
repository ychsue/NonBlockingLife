import type { HealthEpisode } from "../db/schema";
import { parseTaskUrls, type ParsedTaskUrls } from "./taskUrlUtils";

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
  if (!parsed.links.length) throw new Error("沒有可開啟的連結");
  return parsed.isMarkdown
    ? [value]
    : value.split(/\r?\n/).map((line) => line.trim()).filter(Boolean);
}

export function recentHealthSuggestions(episodes: HealthEpisode[]): string[] {
  const suggestions: string[] = [];
  const seen = new Set<string>();
  const recent = [...episodes].sort(
    (left, right) => right.createdAt - left.createdAt,
  );
  for (const value of [
    ...recent.map((episode) => episode.name),
    "頭痛",
    "肚子痛",
    "喉嚨痛",
    "疲倦",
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
