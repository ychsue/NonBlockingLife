import { useAppStore } from "../store/appStore";
import { resolveHealthUrlContext } from "./healthNavigation";

export function healthEpisodeTaskUrl(episodeId: string): string {
  const encoded = encodeURIComponent(episodeId).replace(/\(/g, "%28").replace(/\)/g, "%29");
  return `[查看健康紀錄](?sheet=health&action=navigate&view=detail&episodeId=${encoded})`;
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
      store.showGlobalToast({ message: "這台裝置找不到該筆健康紀錄。", duration: 5000 });
    }
  } catch (reason) {
    useAppStore.getState().showGlobalToast({
      message: `開啟健康紀錄失敗：${reason instanceof Error ? reason.message : String(reason)}`,
      duration: 5000,
    });
  }
}
