# Health MVP Loop 2 綜整

## 文件狀態

- 日期：2026-12-29
- 對應前一輪：
  [discussion_20261228_health_mvp_loop1_synthesis.md](../loop1/discussion_20261228_health_mvp_loop1_synthesis.md)
- 本輪輸入：
  - [gemini_feedback_on_health_mvp_loop_2.md](./gemini_feedback_on_health_mvp_loop_2.md)
  - [ms365_feedback_on_health_mvp_loop2.md](./ms365_feedback_on_health_mvp_loop2.md)
- 性質：第二輪評估與收斂草案，尚未取代 MVP 基準文件。

## 綜合評估

Loop 2 已經可以停止繼續抽象資料模型。兩份意見高度一致，且使用者已在
M365 Copilot 回饋中回答大部分 Loop 1 待決問題。

現在最大的風險不再是「Episode／Observation 概念是否正確」，而是：

1. 10 秒輸入是否真的快速。
2. 補記是否會造成時間與狀態矛盾。
3. 同名 Active Episode 是否誤串。
4. 重新開啟是否有可追溯痕跡。
5. 健康內容是否透過 Task／Scheduled 間接同步。
6. Project Tabs 是否過早膨脹 MVP。

### 建議的整體判斷

```text
可進入 Phase 0 技術驗證
尚不需再開 Loop 3 資料模型討論
在手機 wireframe 通過後可進 Phase 1
```

## 已由使用者表達或確認的方向

以下應視為本輪明確偏好，但仍需在正式 MVP 文件中逐項核定：

| 項目 | 使用者方向 |
| --- | --- |
| 分數 | 0–10 選填，越高越嚴重 |
| 復發 | 原 Episode 已 resolved 後，預設建立新 Episode |
| 誤操作 | 同一 Episode 可重新開啟，並保留重開痕跡 |
| 主要畫面 | Overview + Episode Detail |
| History | 先成為 Overview 的 filter/list |
| Assessment | 留到 MVP+1 或後續 plugin |
| 同名 Active | 允許；系統不可依名稱自行猜測 |
| 補記 | 允許合理的歷史補記，但應防止邏輯矛盾 |
| 預設情境 | 進入健康流程時優先處理「不舒服」 |
| Project Tabs | 使用者可自由釘選 Project 的想法值得保留，暫不應膨脹 MVP |

## 建議凍結的 MVP 決策

### 1. Health 病況是唯一 Phase 1 domain

Phase 1 只做疾病／身體不適：

```text
Health Episode
└─ Observation
```

以下只保留未來方向，不加入 Phase 1：

- 一般獨立 Observation；
- Project Health；
- Project Observation；
- 身體健康／運動成效；
- Assessment；
- 通用 Metric；
- ActionSuggestion；
- 穿戴裝置。

理由：

- 不舒服當下是最清楚、最急迫的使用情境。
- `score` 目前只定義為症狀嚴重度，不能暫時兼任體重、睡眠、次數或進度。
- 通用 Observation 必須面對不同的單位與狀態語意，現在擴張會使 schema 再度發散。

### 2. 兩個核心畫面

```text
Health Overview
└─ Episode Detail
```

Overview 直接提供：

```text
[All] [Active] [Resolved]
```

以及簡單歷史列表，不另建主導航頁籤 History。

### 3. 10 秒快速輸入

新增狀況的理想順序：

```text
1. 最近常用症狀或輸入名稱
2. 可選程度 0–10
3. 可選備註
4. 儲存
```

時間預設現在，Project 可選。

更新 Active Episode：

```text
1. 從 Active card 直接點更新
2. 選「變差／差不多／好轉／已結束」
3. 可選 0–10 與備註
4. 儲存
```

`0` 不代表 Episode 自動結束；只有明確選擇結束才改變 Episode 狀態。

### 4. 常用 chips 僅自動帶入低風險欄位

chips 建議只自動帶入：

- 症狀名稱；
- 時間為現在。

Project／身體部位只能以可取消的建議 chip 出現。

理由是快選名稱不等於一定使用同一個 Project。自動帶入錯誤 Project 雖只需修正一次，
卻可能污染後續查詢與隱私分類。

### 5. 復發與重新開啟

規則：

```text
已 resolved 的 Episode 再發生
→ 建立新 Episode

剛剛誤按結案
→ 在原 Episode 明確選擇「重新開啟」
```

Resolved Episode 的名稱可以出現在歷史或常用 chips，但只作為建立新 Episode 的文字參考。

慢性病或長期狀態若尚未真正結束，應保持 Active 並持續加入 Observation；不需要因為症狀每天變動就反覆新建 Episode。

### 6. 同名 Active Episode

原則：

> 名稱可相同，但系統不能依名稱自動猜測。

不同入口的處理：

| 入口 | 同名 Active 數量 | 行為 |
| --- | --- | --- |
| Episode card 的「更新」 | 任意 | 直接更新該 card，不再詢問 |
| 症狀 chip | 0 | 建立新 Episode |
| 症狀 chip | 1 | 預選該 Episode，仍保留「新增一次」 |
| 症狀 chip | 2+ | 顯示短清單與開始時間，並提供「新增一次」 |
| 手動輸入名稱 | 任意 | 先檢查 Active 同名；不自動合併 |

識別資訊至少有：

- 開始時間；
- 最後更新時間；
- 最近程度；
- Project／位置摘要。

一般使用者通常不會進入第二個以上的多選畫面，因此不會破壞 10 秒流程。

### 7. `occurredAt` 與 `createdAt`

建議採用明確的兩個時間欄位：

```text
occurredAt：描述或觀察實際發生的時間
createdAt：資料寫入系統的時間
```

排序規則：

```text
主要排序：occurredAt 升序
次排序：createdAt 升序
同時仍相同：id 穩定排序
```

Episode Detail 的目前顯示值由 `occurredAt` 最新的 Observation 推導，而不是最後寫入者。

### 8. 補記與狀態不一致

不要禁止合理補記。

例如：

```text
15:00 結案
21:00 補記 12:00 的 Observation
```

應允許，並按 12:00 排列。

如果 Observation 的 `occurredAt` 晚於 Episode `endedAt`，再提供選擇：

```text
[修正時間]
[修正結案時間]
[重新開啟 Episode]
[建立新 Episode]
[取消]
```

不得默默修改狀態或時間。

同一個 `occurredAt` 不應直接視為錯誤，因為可能是同一時間的補充觀察；以 `createdAt`
與 `id` 排序即可。

驗證建議同時放在 UI 與資料服務：

- UI 提供即時提示；
- 資料服務阻止已知的無效狀態組合；
- 服務層不依賴 UI 才能維持 invariant。

### 9. 重新開啟的最小歷史

不需要現在導入完整 Event Sourcing，但也不能只改 `status` 而完全沒有痕跡。

MVP 可使用 Observation 的狀態轉換欄位：

```typescript
interface Observation {
  // ...
  trend?: "worse" | "same" | "better" | "resolved";
  statusTransition?: "resolved" | "reopened";
}
```

時間軸示例：

```text
09:00 開始，6/10
12:00 好轉，2/10
15:00 已結束
15:05 重新開啟：誤按結案
18:00 再次結束
```

其中：

- `trend` 表示症狀程度變化；
- `statusTransition` 表示 Episode 狀態操作；
- `note` 可補充重新開啟原因。

這比只修改 `status` 更可追溯，也比增加完整 `episode_events` store 輕量。
若實作評估發現 Observation 不適合，最小替代方案才是獨立的輕量 Episode Event table。

### 10. 中文文案

建議固定語意：

| 資料狀態 | 使用者文案 | 說明 |
| --- | --- | --- |
| Active → Resolved 操作 | 已結束 | 口語自然，非正式案件用語 |
| Observation 趨勢 | 好轉 | 只表示程度變好 |
| Resolved → Active | 重新開啟 | 明確是修正狀態 |
| 內部 status | `active` / `resolved` | 不因語言改變資料語意 |

不建議使用「收案」作主要按鈕；它在醫療／社福語境可能被解讀為收取個案。
「結案」可理解，但較正式，較適合未來案件管理，不是身體不適的自然說法。

## Deep-link 建議

現有 PWA 已有 `useUrlAction`，可處理 URL query 的 `action`、`sheet` 與 navigate。
目前 `SheetName` 與 App 導覽型別仍是靜態；新增 Health 後需要一併擴充型別、App render
分支與 URL whitelist。

建議 MVP 支援：

```text
?sheet=health&action=navigate
?sheet=health&action=navigate&projectId=<id>
```

若尚未實作的參數：

```text
?sheet=health&action=unimplemented
```

在 Health 入口中 fallback 到 Health Overview，而不是卡在空白畫面。

重要限制：

```text
URL 只預帶 Context，不能暗示或自動建立 Assessment。
URL 跳轉不會自動執行 Task。
URL 跳轉不會自動結束 Episode。
```

應檢查已存在 Project ID；不存在時仍開啟 Overview 並忽略 projectId，不顯示錯誤參數。

## 使用者提出的 Project Tabs

這個構想方向良好，但導航應分成兩層。

```text
第一層：關注範圍
不舒服 | 睡眠 | 運動 | NBL 開發 | +

第二層：該範圍內內容
Overview → Episode Detail → 返回 Overview
```

不可把以下內容全部放在同一排 Tab：

```text
不舒服 | Overview | Detail | 睡眠
```

`-` 的語意也必須固定：

```text
取消釘選
```

它不得刪除 Project、Task、Episode 或 Observation。

### MVP 範圍判斷

建議：

```text
Phase 1：只做固定的「不舒服」Health View，內含 Overview → Detail
Phase 2：加入最小「釘選 Project」功能
Phase 3：才由 Project Tab 整合 Task、Scheduled、Resource、Observation
```

原因是 Project Tabs 會立即帶來：

- Tab 持久化設定；
- 窄螢幕 overflow；
- 多 Tab 無障礙焦點；
- Deep-link 對 projectId 的同步；
- Tab 名稱變更；
- Project 刪除後的處理。

不應先讓這些導航問題阻塞 10 秒病況紀錄。

## 健康同步：需要比 Loop 1 更保守

### 技術結論

只把 `episodes`、`observations` 排除在 `SYNC_TABLES` 外，不能保證健康資料不外流。

現有同步是以 Task／Scheduled 等整筆 JSON 資料進行。若這些資料包含：

- 健康相關名稱；
- 健康備註；
- 健康 URL；
- health Project ID；
- 未來 Episode／Task 關聯；

就可能即使 Episode store 未同步，健康資訊仍透過一般 Task 同步。

此外，`projects` 本身也在同步 allowlist 中。若建立 `health.body.head` 樹，
則該分類結構可能被同步。

### MVP 建議

最安全的 Phase 1 是：

```text
Health Episode、Observation 與健康 Project 先完全本機儲存
MVP 暫不提供 Health 雲端同步開關
```

同時不應宣稱「只有 Task 會同步，所以健康內容一定安全」。使用者仍可主動把健康內容寫進一般 Task。

關聯 Task 時，UI 可提示：

```text
此 Task／Scheduled 依原本設定同步；請勿在其備註中加入敏感健康內容。
```

若未來要做獨立 Health opt-in，Phase 0 必須先設計：

1. Project 的 privacy／sync scope。
2. Task 上 health project reference 的處理。
3. Task 名稱／備註／URL 是否需要脫敏。
4. 只同步 Episode 但不同步關聯 Task 時的殘留連結。
5. 兩端不同同步選項的衝突規則。
6. 刪除 Project reference 時的遠端清理。

在這些尚未完成前，最好不要把「健康同步 opt-in」當作 Phase 1 可用功能。

MVP 本機 only 不會封死未來同步。現在即可先保留：

```text
id
createdAt
updatedAt
deleted / tombstone strategy
stable targetType + targetId
sync scope metadata
```

這些欄位可讓未來新增 Health-specific sync allowlist 時，不必重建 Episode 與
Observation。真正需要後續設計的是同步邊界與隱私分類，不是目前的主要資料內容。

## Assessment

兩份 Loop 2 都認同延後，評估為正確。

MVP 中：

```text
Observation.note = 一般備註
```

不顯示「Assessment」、「AI 判斷」或「可能原因」等功能入口。

原始 MVP 文件中應新增未來清單項目，以免忘記：

```text
Assessment Plugin
- 使用者或個人 AI 對 Observation 形成可追溯解讀
- 不覆寫 Observation
- 不自動產生或執行 Task
- 清楚標示來源與非醫療診斷
```

不需要在 Loop 2 再設計其 schema。

## 建議採用的 Schema 差異

相較 Loop 1：

```typescript
interface Observation {
  id: string;
  targetType: "episode";
  targetId: string;
  kind: "health";
  occurredAt: number;
  createdAt: number;
  updatedAt: number;
  score?: number; // 0–10，越高越嚴重
  trend?: "worse" | "same" | "better" | "resolved";
  statusTransition?: "resolved" | "reopened";
  note?: string;
  projectIds?: string[];
}
```

修正項目：

- 移除拼字錯誤候選 `coccurredAt`，正式只用 `occurredAt`。
- 不加入 `scoreKind` 或 `relief`。
- `score` 為選填。
- `trend` 不一定存在；可只記錄備註。
- 新增 `statusTransition` 只處理 Episode 狀態留痕。

Episode 的 `status` 是目前狀態，Observation 的 `statusTransition` 是歷史事件。

## Phase 0 技術驗證清單

開始 UI 實作前需驗證：

1. Dexie version 能新增 `episodes` 與 `observations`。
2. Episode + 第一筆 Observation 可在同一 transaction 寫入。
3. 既有 `applyChange` 能處理新表主鍵 `id`。
4. Health changes 是否確實不進入既有 sync allowlist。
5. Health Project 與相關 Task 是否可能間接同步敏感關係。
6. `occurredAt`、`createdAt`、`id` 的穩定排序。
7. 補記晚於 `endedAt` 的 service validation。
8. `statusTransition` 與 `status` 的原子更新。
9. `useUrlAction` 增加 Health navigate whitelist 與 fallback。
10. 重新開啟、再次結案的時間軸顯示。
11. 同名 Active 的查詢與快速選擇。
12. 舊資料缺少新欄位時的讀取相容。

## Phase 1 驗收情境

1. 從 Overview 建立頭痛：不選 Project，也能在 10 秒內儲存。
2. 不輸入分數，只寫備註，仍可儲存。
3. 30 分鐘後從 Active card 更新為「好轉」。
4. 同時建立肚子痛，兩筆 Episode 並存。
5. 同名 Active chip 顯示既有 Episode 與「新增一次」。
6. 0/10 仍不會結案。
7. 結案後只能明確重新開啟或建立新 Episode。
8. 21:00 補記 12:00，時間軸以 12:00 排序。
9. 21:00 為 18:00 補記到已於 15:00 結案的 Episode 時，提示選擇修正方式。
10. 重新開啟後，時間軸保留結案與重開事件。
11. 開始「休息」Task，不改變 Episode 狀態。
12. 完成「休息」Task，不改變 Episode 狀態。
13. App reload 後，Active 與最近 Observation 顯示一致。
14. 一般 Task sync 不可主動同步 Episode 或 Observation。
15. 若使用者把健康內容寫進一般 Task，App 應至少有敏感同步提示。
16. 未知或未實作 Deep-link 一律安全回到 Health Overview。

## 評估後的 MVP 邊界

### Frozen

- Episode + Observation。
- 多 Active。
- 0–10 選填，越高越嚴重。
- 快速 chips。
- Overview + Episode Detail。
- 補記。
- 新 Episode／重新開啟規則。
- 同名防誤串。
- `occurredAt` 排序。
- Task、Scheduled 關聯顯示，但不改 runningTask。
- Deep-link Health whitelist。
- 健康資料本機 only。

### Defer

- Assessment。
- 自訂 Project Tabs。
- 一般 Observation。
- Project Health。
- 身體健康／運動成效。
- 通用 Metric。
- Health cloud sync。
- 匯出與 Supabase 分析。
- 穿戴裝置。
- 獨立 App 或 Window。

## 使用者已確認的 Loop 2 決定

1. **Phase 1 Health 病程完全本機儲存，雲端同步延後。**
   - 理由是避免 Task、Project、備註與 URL 的間接洩漏。
   - 資料表仍保留可供未來同步的 ID 與時間欄位。
2. **重開紀錄使用 Observation 的 `statusTransition`。**
   - `resolved` 與 `reopened` 都保留在時間軸。
   - 不在 MVP 導入完整 Event Sourcing。
3. **自訂 Project Tabs 延後至 Phase 2。**
   - Phase 1 先保留固定「不舒服」View 的 Overview → Detail 動線。

其他提案可維持為 roadmap：

```text
MVP：不舒服
Phase 2：使用者釘選 Project View
Phase 3：一般 Observation、Project Health、Assessment Plugin
```

## 評語

兩份 Loop 2 回饋都沒有要求更大的 Health MVP，反而協助刪減和鎖定邊界，這是成熟的收斂結果。

其中最重要的三個新增判斷是：

1. **Project 與身體部位不得阻塞快速紀錄。**
2. **「結束」是明確操作，不由分數 0 或完成 Task 推導。**
3. **隱私邊界不只涉及 Health store，還涉及 Project、Task、Scheduled 與 URL 的間接內容。**

三項決策已確認，建議更新原始 MVP 為正式的 `MVP v1`，接著先做手機 wireframe 與
Phase 0 技術驗證，不必再進行一次資料概念討論。
