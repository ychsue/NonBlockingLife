import { describe, expect, it } from "vitest";
import { parseTaskUrls } from "../taskUrlUtils";

describe("parseTaskUrls", () => {
  it("keeps a single URL compatible", () => {
    expect(parseTaskUrls("https://example.com/task")).toEqual({
      links: [{ label: "https://example.com/task", href: "https://example.com/task" }],
      issues: [],
      isMarkdown: false,
    });
  });

  it("parses multiple Markdown links", () => {
    expect(
      parseTaskUrls(
        "[Windows](vscode://file/C:/repo/task.md)\n[Linux](vscode://file/home/user/repo/task.md)",
      ).links,
    ).toEqual([
      { label: "Windows", href: "vscode://file/C:/repo/task.md" },
      { label: "Linux", href: "vscode://file/home/user/repo/task.md" },
    ]);
  });

  it("supports user-installed custom schemes", () => {
    expect(parseTaskUrls("[Translate](googletranslate://translate?text=hello)").links).toEqual([
      {
        label: "Translate",
        href: "googletranslate://translate?text=hello",
      },
    ]);
  });

  it("supports balanced parentheses in a URL", () => {
    expect(parseTaskUrls("[Reference](https://example.com/a_(b))").links[0]).toEqual({
      label: "Reference",
      href: "https://example.com/a_(b)",
    });
  });

  it.each([
    "javascript:alert(1)",
    "JAVASCRIPT:alert(1)",
    "data:text/html,<h1>unsafe</h1>",
    "vbscript:msgbox(1)",
  ])("blocks dangerous scheme %s", (value) => {
    expect(parseTaskUrls(value).links).toEqual([]);
    expect(parseTaskUrls(value).issues).not.toEqual([]);
  });

  it("reports malformed Markdown without treating it as a URL", () => {
    const parsed = parseTaskUrls("[Notion](https://notion.so/example");
    expect(parsed.links).toEqual([]);
    expect(parsed.issues).not.toEqual([]);
  });
});
