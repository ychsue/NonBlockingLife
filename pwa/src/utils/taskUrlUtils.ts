import { useDialogStore } from "../store/dialogStore";
import { useAppStore } from "../store/appStore";
import { openExternalHref } from "./shortcutUtils";
import { getT } from "../i18n";
import { isHealthTaskLink, openHealthTaskLink } from "./healthTaskLink";

export interface TaskUrlLink {
  label: string;
  href: string;
}

export interface ParsedTaskUrls {
  links: TaskUrlLink[];
  issues: string[];
  isMarkdown: boolean;
}

const BLOCKED_SCHEMES = new Set([
  "javascript",
  "vbscript",
  "data",
  "blob",
  "about",
]);

function validateTaskUrl(value: string): string | null {
  const t = getT({
    "zh-TW": {
      "URL不可為空": "URL 不可為空",
      "URL 含有控制字元": "URL 含有控制字元",
      "URL 含有未編碼的空白": "URL 含有未編碼的空白",
      "不允許開啟 {x}: URL": "不允許開啟 {x}: URL",
    },
    "ja": {
      "URL不可為空": "URL は空にできません",
      "URL 含有控制字元": "URL に制御文字が含まれています",
      "URL 含有未編碼的空白": "URL にエンコードされていない空白が含まれています",
      "不允許開啟 {x}: URL": "{x} の URL は開けません",
    },
    "en": {
      "URL不可為空": "URL cannot be empty",
      "URL 含有控制字元": "URL contains control characters",
      "URL 含有未編碼的空白": "URL contains unencoded whitespace",
      "不允許開啟 {x}: URL": "Opening {x} URLs is not allowed",
    }
  });
  const href = value.trim();
  if (!href || href === "None") return t("URL不可為空");
  if (/[\u0000-\u001f\u007f]/.test(href)) return t("URL 含有控制字元");
  if (/\s/.test(href)) return t("URL 含有未編碼的空白");

  const scheme = href.match(/^([A-Za-z][A-Za-z0-9+.-]*):/)?.[1].toLowerCase();
  if (scheme && BLOCKED_SCHEMES.has(scheme)) {
    return t("不允許開啟 {x}: URL", { x: scheme });
  }

  return null;
}

function parseMarkdownLinks(value: string): {
  links: TaskUrlLink[];
  issues: string[];
  foundSyntax: boolean;
} {
  const t = getT({
    "zh-TW": {
      "Markdown 連結缺少右括號": "Markdown 連結缺少右括號",
      "未命名 URL": "未命名 URL"
    },
    "ja": {
      "Markdown 連結缺少右括號": "Markdown のリンクに右括弧がありません",
      "未命名 URL": "名前のない URL"
    },
    "en": {
      "Markdown 連結缺少右括號": "Markdown link is missing closing parenthesis",
      "未命名 URL": "Unnamed URL"
    }
  });
  const links: TaskUrlLink[] = [];
  const issues: string[] = [];
  let foundSyntax = false;

  for (let index = 0; index < value.length; index += 1) {
    if (value[index] !== "[" || value[index - 1] === "!") continue;

    const labelEnd = value.indexOf("](", index + 1);
    if (labelEnd < 0) continue;
    foundSyntax = true;

    const hrefStart = labelEnd + 2;
    let depth = 1;
    let hrefEnd = -1;
    for (let cursor = hrefStart; cursor < value.length; cursor += 1) {
      if (value[cursor] === "\\" && cursor + 1 < value.length) {
        cursor += 1;
        continue;
      }
      if (value[cursor] === "(") depth += 1;
      if (value[cursor] === ")") depth -= 1;
      if (depth === 0) {
        hrefEnd = cursor;
        break;
      }
    }

    if (hrefEnd < 0) {
      issues.push(t("Markdown 連結缺少右括號"));
      continue;
    }

    const label = value.slice(index + 1, labelEnd).trim();
    const href = value
      .slice(hrefStart, hrefEnd)
      .trim()
      .replace(/\\([\\()])/g, "$1");
    const issue = validateTaskUrl(href);
    if (issue) {
      issues.push(`${label || href || t("未命名 URL")}：${issue}`);
    } else {
      links.push({ label: label || href, href });
    }
    index = hrefEnd;
  }

  return { links, issues, foundSyntax };
}

export function parseTaskUrls(value: unknown): ParsedTaskUrls {
  if (typeof value !== "string" || !value.trim() || value.trim() === "None") {
    return { links: [], issues: [], isMarkdown: false };
  }

  const markdown = parseMarkdownLinks(value);
  if (markdown.foundSyntax) {
    return {
      links: markdown.links,
      issues: markdown.issues,
      isMarkdown: true,
    };
  }

  const href = value.trim();
  const issue = validateTaskUrl(href);
  return {
    links: issue ? [] : [{ label: href, href }],
    issues: issue ? [issue] : [],
    isMarkdown: false,
  };
}

function getDialogText() {
  const locale = useAppStore.getState().locale;
  if (locale === "zh-TW") {
    return {
      chooseTitle: "選擇要開啟的連結",
      chooseMessage: "這個項目包含多個連結。",
      cancel: "取消",
      invalidTitle: "無法開啟連結",
      invalidMessage: "URL 格式錯誤或使用了不允許的 scheme。",
      close: "關閉",
    };
  }
  if (locale === "ja") {
    return {
      chooseTitle: "開くリンクを選択",
      chooseMessage: "この項目には複数のリンクがあります。",
      cancel: "キャンセル",
      invalidTitle: "リンクを開けません",
      invalidMessage: "URL の形式が無効か、許可されていない scheme です。",
      close: "閉じる",
    };
  }
  return {
    chooseTitle: "Choose a link",
    chooseMessage: "This item contains multiple links.",
    cancel: "Cancel",
    invalidTitle: "Cannot open link",
    invalidMessage: "The URL is invalid or uses a blocked scheme.",
    close: "Close",
  };
}

export async function chooseTaskUrl(value: unknown): Promise<string | null> {
  const parsed = parseTaskUrls(value);
  if (parsed.links.length === 1 && parsed.issues.length === 0) {
    return parsed.links[0].href;
  }

  const text = getDialogText();
  const dialog = useDialogStore.getState();
  if (parsed.links.length === 0) {
    await dialog.openDialog({
      title: text.invalidTitle,
      message: parsed.issues.join("\n") || text.invalidMessage,
      type: "warning",
      actions: [{ id: "close", label: text.close }],
    });
    return null;
  }

  const { actionId } = await dialog.openDialog({
    title: text.chooseTitle,
    message: (
      parsed.issues.length
        ? `${text.chooseMessage}\n${parsed.issues.join("\n")}`
        : text.chooseMessage
    ),
    actions: [
      { id: "cancel", label: text.cancel, className: "bg-gray-500 hover:bg-gray-600" },
      ...parsed.links.map((link, index) => ({
        id: String(index),
        label: link.label,
      })),
    ],
  });

  if (actionId === "cancel") return null;
  const selected = Number(actionId);
  return Number.isInteger(selected) ? (parsed.links[selected]?.href ?? null) : null;
}

export async function openTaskUrl(
  value: unknown,
  newTab = true,
): Promise<void> {
  const href = await chooseTaskUrl(value);
  if (href && isHealthTaskLink(href)) await openHealthTaskLink(href);
  else if (href) openExternalHref(href, newTab);
}
