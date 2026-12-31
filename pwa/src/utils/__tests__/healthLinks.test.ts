import { describe, expect, it } from "vitest";
import type { HealthEpisode } from "../../db/schema";
import { mergeHealthUrls, parseHealthLinks, recentHealthSuggestions, validateHealthUrls } from "../healthLinks";

function episode(name: string, createdAt: number, startedAt: number): HealthEpisode {
  return {
    id: `${name}-${createdAt}`,
    name,
    kind: "health",
    status: "resolved",
    createdAt,
    updatedAt: createdAt,
    startedAt,
  };
}

describe("health suggestions and links", () => {
  it("uses creation time, deduplicates names and fills remaining slots", () => {
    expect(recentHealthSuggestions([
      episode(" 鼻塞 ", 10, 999),
      episode("鼻塞", 20, 1),
      episode("喉嚨痛", 30, 2),
    ])).toEqual(["喉嚨痛", "鼻塞", "頭痛", "肚子痛", "疲倦"]);
    expect(recentHealthSuggestions([])).toEqual(["頭痛", "肚子痛", "喉嚨痛", "疲倦"]);
    expect(recentHealthSuggestions(["a", "b", "c", "d", "e", "f"].map((name, i) => episode(name, i, i))))
      .toEqual(["f", "e", "d", "c", "b"]);
  });

  it("supports plain URLs and rejects links blocked by ExternalA", () => {
    expect(validateHealthUrls(["  https://example.com/a.png  ", "", "http://example.org"])).toEqual([
      "https://example.com/a.png", "http://example.org",
    ]);
    expect(validateHealthUrls([])).toBeUndefined();
    expect(() => validateHealthUrls(["https://example.com/a b"])).toThrow();
    expect(() => validateHealthUrls(["data:image/png;base64,abc"])).toThrow();
  });

  it("preserves Markdown text while extracting labeled and relative links", () => {
    const text = "[Yahoo](https://example.com)\n[Google](https://example.org)\n說明文字\n[紀錄](?sheet=health&action=navigate&view=detail&episodeId=ep-1)";
    expect(validateHealthUrls(text.split("\n"))).toEqual([text]);
    expect(parseHealthLinks(text).links).toEqual([
      { label: "Yahoo", href: "https://example.com" },
      { label: "Google", href: "https://example.org" },
      { label: "紀錄", href: "?sheet=health&action=navigate&view=detail&episodeId=ep-1" },
    ]);
    expect(() => validateHealthUrls(["[unsafe](javascript:alert(1))"])).toThrow();
    expect(() => validateHealthUrls(["[broken](https://example.com"])).toThrow();
  });

  it("keeps Markdown and plain links accessible when they are combined", () => {
    const url = "https://example.com/a](b)";
    const merged = mergeHealthUrls(["[Note](https://example.com/note)"], [url]);
    expect(parseHealthLinks((merged ?? []).join("\n")).links.map((link) => link.href)).toEqual([
      "https://example.com/note", url,
    ]);
  });
});
