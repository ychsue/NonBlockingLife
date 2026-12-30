# Health MVP Phase 0 驗證結果

日期：2026-12-30

## 結果

Phase 0 的資料與 deep-link 技術護欄已完成，可進入手機 wireframe 驗證。

## 已驗證

| 項目 | 結果 |
| --- | --- |
| Dexie `episodes` / `observations` | 以 DB version 8 新增，主鍵皆為 `id` |
| Episode + 第一筆 Observation | 同一 transaction；第二筆寫入失敗會 rollback |
| `applyChange` 主鍵 | Health 表可使用 `id`，不會套用預設 `taskId` |
| Local-only | Health 表不在 `SYNC_TABLES`，Health changes 不寫入 `change_log` |
| 穩定排序 | `occurredAt` → `createdAt` → `id` |
| `endedAt` invariant | Episode 已結束後，晚於 `endedAt` 的一般 Observation 被阻擋 |
| 狀態原子更新 | `resolved` / `reopened` 與 Observation history 同一 transaction |
| 重新開啟 rollback | History 寫入失敗時 Episode 狀態不變 |
| 同名 Active | 可查出多筆並依 `startedAt` 排序，不自動合併 |
| Deep-link fallback | 未知 action／view／ID 回到 Overview |
| 舊資料相容 | Episode／Observation 新 store 不改動既有 records；缺少選填欄位可正常讀取 |

## Deep-link contract

```text
?sheet=health&action=navigate
?sheet=health&action=navigate&projectId=<existing-id>
?sheet=health&action=navigate&view=detail&episodeId=<existing-id>
```

`view` 只在需要區分 Health 內部畫面時使用：

- 沒有 `view`：Overview。
- `view=detail` 且 Episode ID 有效：Detail。
- 其餘情況：Overview。

因此 MVP 不必在所有 deep-link 都加 `view=`；基礎入口直接省略即可。

## 已知限制

- Phase 0 畫面只是可驗證路由的 shell，不是 Phase 1 UI。
- Health Project 與 Episode／Observation 尚未建立自動雲端同步。
- 使用者若主動把健康內容寫進一般 Task、Scheduled、Project 名稱、備註或 URL，
  既有雲端同步仍可能上傳該內容。Phase 1 必須在關聯入口提供敏感同步提示。
- 目前沒有 Health opt-in 雲端同步；若未來加入，需另外定義 privacy/sync scope，
  不能只把兩張 Health 表加入 allowlist。

## 驗證命令

```powershell
cd pwa
npm test -- --run --globals `
  src/db/__tests__/health.test.ts `
  src/hooks/__tests__/useUrlAction.health.test.ts `
  src/db/__tests__/changeLog.test.ts `
  src/db/__tests__/sync.test.ts
npm run build
```

## 下一步

先依 [health_mvp_mobile_wireframe_phase0.md](./health_mvp_mobile_wireframe_phase0.md)
完成手機走查，再開始 Phase 1 的 Health Overview、quick form 與 Episode Detail。
