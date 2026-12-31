import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { HealthLinksList } from "./HealthLinks";

describe("health links", () => {
  it("does not load an image before the user requests a preview", () => {
    const html = renderToStaticMarkup(<HealthLinksList urls={["https://example.com/image.png"]} />);
    expect(html).toContain("預覽圖片");
    expect(html).not.toContain("<img");
  });

  it("renders Markdown labels and a multi-link chooser without previewing relative links", () => {
    const html = renderToStaticMarkup(
      <HealthLinksList urls={["[Yahoo](https://example.com)\n[紀錄](?sheet=health&action=navigate&view=detail&episodeId=ep-1)"]} />,
    );
    expect(html).toContain("選擇連結");
    expect(html).toContain('role="link" tabindex="0"');
    expect(html).toContain(">Yahoo</a>");
    expect(html).toContain(">紀錄</a>");
    expect(html.match(/預覽圖片/g)).toHaveLength(1);
    expect(html).not.toContain("<img");
  });
});
