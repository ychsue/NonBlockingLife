import { useAppStore } from "../store/appStore";
import { resolveHealthUrlContext } from "./healthNavigation";
import { getT } from "../i18n";

const translations = {
  "zh-TW": { label: "查看健康紀錄", missing: "這台裝置找不到該筆健康紀錄。", failed: "開啟健康紀錄失敗：{error}" },
  en: { label: "View health record", missing: "This health record was not found on this device.", failed: "Could not open health record: {error}" },
  ja: { label: "体調記録を見る", missing: "この端末に体調記録が見つかりません。", failed: "体調記録を開けませんでした：{error}" },
};

export function healthEpisodeTaskUrl(episodeId: string): string {
  const encoded = encodeURIComponent(episodeId).replace(/\(/g, "%28").replace(/\)/g, "%29");
  return `[${getT(translations)("label")}](?sheet=health&action=navigate&view=detail&episodeId=${encoded})`;
}

export function isHealthTaskLink(href: string): boolean {
  if (!href.startsWith("?")) return false;
  const params = new URLSearchParams(href);
  return params.get("sheet") === "health" && params.get("action") === "navigate";
}

export async function openHealthTaskLink(href: string): Promise<void> {
  try {
    const context = await resolveHealthUrlContext(new URLSearchParams(href));
    const store = useAppStore.getState();
    store.setHealthUrlContext(context);
    store.setCurrentSheet("health");
    if (context.view !== "detail") {
      store.showGlobalToast({ message: getT(translations)("missing"), duration: 5000 });
    }
  } catch (reason) {
    useAppStore.getState().showGlobalToast({
      message: getT(translations)("failed", { error: reason instanceof Error ? reason.message : String(reason) }),
      duration: 5000,
    });
  }
}
