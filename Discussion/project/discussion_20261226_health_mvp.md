# Health MVP 討論統整

## 文件目的

本文件整理自
[discussion_20261225_project_and_health.md](./discussion_20261225_project_and_health.md)，
目標是定義 NBL 健康管理第一版，並保留未來擴展至一般 Project 的可能性。

這份文件也可以作為給其他 AI 共同閱讀的基準文件。後續若 Gemini 或
Microsoft 365 Copilot 提出調整，應把「是否改變 MVP」與「是否保留作為未來方向」
分開記錄。

## 一句話結論

> Project 是使用者自建的階層式範圍；Task、Episode、Resource 是可追蹤主體；
> Execution Log 記錄任務執行，Observation 記錄某時間點的狀態、感受、量測或結果。

Health MVP 聚焦在：

```text
Health Episode + Health Observation
```

使用者介面則不要求理解這兩個技術名詞。

## 已收斂的核心模型

```mermaid
flowchart TB
  P["Project<br/>長期範圍、分類或主題"]
  T["Task<br/>要做的事情"]
  E["Episode<br/>一段持續狀態"]
  R["Task Run<br/>某次實際執行"]

  X["Execution Log<br/>Start / Interrupt / End"]
  O["Observation<br/>狀態、感受、結果、量測"]

  P --- T
  P --- E
  T --> R
  R --> X
  R --> O
  E --> O
  P --> O
```

### Project

Project 是使用者自建的長期範圍樹，可以代表：

```text
生活
├─ 健康
│  ├─ 身體
│  │  ├─ 頭部
│  │  └─ 胃部
│  └─ 心理
└─ 工作
   └─ NBL
```

Project 不一定是工作專案，也可以是部門、時期、身體部位、技能或任意分類。

### `parentId` 與 `projectIds`

兩者回答不同問題：

| 欄位                     | 意義                                            |
| ------------------------ | ----------------------------------------------- |
| `ProjectItem.parentId` | Project 節點在樹上的哪個位置                    |
| `Entity.projectIds`    | Task、Episode、Resource 與哪些 Project 節點相關 |

```text
parentId
→ 單一父節點，建立階層樹

projectIds
→ 多重引用，像 Tag 一樣讓一筆資料同時屬於多個範圍
```

例如一次症狀可同時關聯：

```text
頭部
眼睛
睡眠不足
```

### Episode

Episode 是某個主題下一次實際發生、持續一段時間的狀態。

```text
Project / Topic：頭痛
Episode A：2026-12-25 這次頭痛
Episode B：2026-12-28 另一次頭痛
```

不同 Episode 可以有各自的開始與結束時間。允許多筆 Episode 同時處於 `active`。

### Observation

Observation 是某個主體在某個時間點留下的：

- 狀態；
- 感受；
- 結果；
- 主觀評分；
- 裝置量測；
- 備註。

```text
Episode：12/25 的頭痛

Observation 09:00：6/10
Observation 12:00：2/10
Observation 15:00：已緩解
```

Observation 必須累積為時間序列，不應只覆寫一個「目前狀態」欄位。

### Execution Log

Execution Log 回答：

```text
這個 Task 何時開始、停止、中斷或完成？
```

例如：

```text
18:00 START
18:15 INTERRUPT
18:40 END
```

它不應改名為 Observation，也不應由 Health Observation 控制。

### Task 也可以有 Observation

Task 的執行與觀察可同時存在：

```text
Task：每天跑 5 km
Task Run：12/26 的跑步
Execution Log：18:00 Start，18:40 End
Observation：完成 3 km、膝蓋不適 2/10、睡眠不足
```

因此底層觀察模型可以預留多種 target，但 MVP 先只開放 Health Episode：

```typescript
type ObservationTargetType =
  | "episode"
  | "task"
  | "taskRun"
  | "project"
  | "resource";
```

使用者不需要看到這些型別名稱。依情境顯示：

| 附著對象       | 使用者看到的名稱   |
| -------------- | ------------------ |
| Health Episode | 狀況更新           |
| Task           | Check-in           |
| Task Run       | 執行回饋           |
| Project        | 專案健康／進度更新 |
| Resource       | 使用筆記           |

## 為什麼不能把這些都塞進 Selection Cache

Selection Cache 與 `runningTask` 的職責是：

```text
目前要執行哪一個 Task？
```

它維持單一執行焦點，一次通常只有一個 `runningTask`。

Health Episode 的職責是：

```text
目前有哪些身心狀況仍存在？
```

人可能同時頭痛、肚子痛與眼睛乾，因此允許多個 `active` Episode。

```mermaid
flowchart LR
  H["頭痛 Active"]
  S["休息 Task Running"]

  H --- P["共同 Project：health.body.head"]
  S --- P

  H x--x S
```

最後的 `x--x` 表示兩者：

- 不共用狀態；
- 不互相取代；
- 可以因共同 Project 顯示關聯。

完成「休息」Task，不代表頭痛自動結束。頭痛是否結束，需要新的 Observation 明確確認。

## Health MVP 使用者故事

### 故事一：新增一個症狀

使用者：

1. 點選「現在怎麼樣？」。
2. 填寫症狀名稱，例如「頭痛」。
3. 選擇身體部位或 Project。
4. 輸入目前程度 0–10。
5. 選擇時間，預設為現在。
6. 選填備註。
7. 儲存。

系統在一次操作中建立：

```text
Episode：這次頭痛
Observation：開始時的時間、程度與備註
```

使用者不應被迫先理解 Episode 與 Observation。

### 故事二：更新目前症狀

使用者：

1. 在 Overview 選擇 Active 的「頭痛」。
2. 點選「更新」。
3. 輸入目前程度。
4. 可選擇「變差／未變／緩解／已結束」。
5. 選填備註並儲存。

系統：

- 變差、未變或緩解：新增 Observation，Episode 保持 Active。
- 已結束：新增最後 Observation，Episode 變成 Resolved。

### 故事三：找到相關任務與資料

使用者選擇 `health.body.head` 後，分組看到：

```text
目前狀況
- Active：頭痛 6/10
- Recent：眼睛乾，已緩解

可執行項目
- Micro Task：找安靜的地方休息
- Scheduled：每天 18:00 吃藥
- Task Pool：安排眼科回診

參考資料
- Resource：醫囑
- Resource：就醫紀錄
```

不同類型分組顯示，因為其操作不同：

- Episode：新增觀察、標記已緩解。
- Task：Start、Interrupt、End。
- Scheduled：調整時間或提醒。
- Resource：開啟、閱讀、編輯。

## 建議的 MVP 畫面

### 1. Health Overview

預設顯示目前的 Active Episodes：

```text
現在怎麼樣？                    [新增]

頭痛                   6/10
最近 10:30，比上次緩解
[更新]

肚子痛                 3/10
最近 昨天，狀況持續
[更新]
```

卡片中的目前程度由最新 Observation 推導，不另外存一份容易不一致的「目前數值」。

### 2. Episode Detail

```text
頭痛
Active
health.body.head
開始：12/25 09:00

09:00  6/10
10:30  4/10
12:00  2/10

相關 Tasks
- 休息
- 吃藥

[新增觀察] [標記已緩解]
```

可使用時間軸或簡單折線圖，不需要第一版就做複雜圖表。

### 3. History

先提供：

- 依時間查看 Episodes；
- 篩選 Active／Resolved；
- 依 Project／身體部位查看；
- 點入 Episode Detail。

## MVP 表單

第一版只要求：

1. 症狀或狀況名稱。
2. `projectIds`／身體部位。
3. 0–10 程度。
4. 開始時間，預設現在。
5. 備註，選填。

暫不加入：

- 複雜的穿戴裝置資料；
- 多維度問卷；
- 體溫、脈搏、睡眠等完整欄位；
- 自動醫療判斷；
- 因果關係編輯器；
- AI 診斷或治療建議；
- 專案健康儀表板；
- 獨立 Avalonia Window。

## MVP 資料模型

```typescript
interface HealthEpisode {
  id: string;
  title: string;
  projectIds?: string[];
  startedAt: number;
  endedAt?: number;
  status: "active" | "resolved";
  createdAt: number;
  updatedAt: number;
}

type ObservationTargetType = "episode";

interface Observation {
  id: string;
  targetType: ObservationTargetType;
  targetId: string;
  recordedAt: number;
  kind: "health";
  score?: number;
  scoreKind?: "severity" | "relief";
  trend?: "worse" | "same" | "better" | "resolved";
  note?: string;
  projectIds?: string[];
  createdAt: number;
  updatedAt: number;
}
```

### 保留擴充彈性的欄位

MVP 的 Health 只使用 `targetType: "episode"`，但資料模型保留：

```text
targetType + targetId
```

而不是直接固定 `episodeId`。

未來只需擴充 `targetType`，即可讓同一份 Observation 能力支援 Task、Task Run、
Project 或 Resource。

## Project／Context 相容策略

### 不採用

- 不強迫使用者重新輸入資料。
- 不強迫手動 migrate。
- 不一次把 `projectIds` 改名為 `contextIds`。
- 不要求舊版 App 能理解所有新資料。

### 採用

1. 保留既有 `projectIds?: string[]`。
2. 新增共用 `ProjectContextLink` 型別。
3. 將 Project 關聯逐步擴充至 Task Pool、Micro Task、Resource、Episode。
4. 缺少 `projectIds` 的舊資料視為空陣列。
5. 舊 Task Pool 的單值 `project` 使用 lazy migration。
6. 只有能明確對應 ID 的舊值才轉換，不猜測。
7. 新增 Dexie store 時升級 DB version，但不全面改寫既有資料。
8. 先不做獨立 `entity_contexts` 關聯表；等跨型態查詢確實變慢再考慮。

```mermaid
flowchart LR
  OLD["舊資料<br/>沒有 projectIds"]
  READ["相容讀取"]
  EDIT["使用者編輯"]
  NEW["補上 projectIds"]

  OLD --> READ
  READ --> EDIT
  EDIT --> NEW
```

## 同步與隱私

健康資料比一般 Task 更敏感。

建議：

1. 本機優先。
2. 健康同步需獨立 opt-in。
3. 可只同步 Task、不同步健康資料。
4. 初版不可暗示 App 提供醫療建議。
5. 同步出錯時明確提示，不可默默視為已備份。
6. 健康刪除、重置與匯出需清楚告知範圍。

## 狀態規則

```mermaid
stateDiagram-v2
  [*] --> Active: 建立 Episode
  Active --> Active: 新增 Observation
  Active --> Resolved: 已結束
  Resolved --> Active: 復發
```

重要規則：

- 同時允許多筆 Active Episode。
- Observation 不切換 `runningTask`。
- 最新 Observation 提供目前顯示數值。
- Episode resolved 後仍保留 Observation 歷史。
- 復發建立新 Episode，或明確讓既有 Episode 回到 Active；MVP 需選擇並一致處理。

## 實作順序

### Phase 0：架構準備

1. 定義 `ProjectContextLink`。
2. 定義 Observation target type。
3. 決定舊 Task Pool `project` 的解析策略。
4. 補上 Dexie schema migration。
5. 補上同步 allowlist 與主鍵判斷。

### Phase 1：Health 基礎

1. 新增 `episodes` store。
2. 新增 `observations` store。
3. 新增症狀表單。
4. 建立 Episode 時同步建立第一筆 Observation。
5. 更新 Active Episode。
6. 標記 Resolved。

### Phase 2：查看與關聯

1. Health Overview。
2. Episode Detail。
3. Observation 時間軸。
4. 依 Project 篩選。
5. 顯示同一 Project 的 Tasks、Scheduled 與 Resources。

### Phase 3：未來擴充

1. Task Check-in。
2. Task Run Observation。
3. Project health／Project Check-in。
4. Resource Observation。
5. 穿戴裝置資料。
6. 趨勢分析與建議。

## 尚未決定的 MVP 問題

這些問題適合拿給其他 AI 從使用者角度評論：

1. Episode 的主要動詞應稱為「新增症狀」、「目前狀況」還是「新增狀況」？
2. `Resolved` 在中文 UI 應稱為「已緩解」、「已結束」還是「已恢復」？
3. 同一症狀復發時，應預設建立新 Episode，還是恢復舊 Episode？
4. 0–10 分數是否必填，或保留「只寫備註」？
5. 分數方向應固定成「越高越嚴重」，還是建立時決定 severity／relief？
6. 更新狀況時是否需要「開始時間」；預設現在是否足夠？
7. 同一次更新是否可以同時記錄多個身體部位？
8. 使用者是否需要看到 Observation 時間軸，或先只顯示簡單列表？
9. Health 入口放在主要 Tab、Hamburger menu，還是 Dashboard card？
10. 是否需要「稍後提醒我更新」的 Scheduled 關聯？

## 建議邀請其他 AI 評論的範圍

可以讓三個 AI 做不同角色：

| AI／工具              | 建議角色                                                      |
| --------------------- | ------------------------------------------------------------- |
| VS Code Copilot       | 依現有 NBL 程式碼驗證資料模型、IndexedDB、同步與相容成本      |
| Gemini                | 從產品概念、使用者心理與多種 UI 替代方案挑戰設計              |
| Microsoft 365 Copilot | 從日常健康紀錄、手機輸入、提醒與 Office／個人工作流可用性評估 |

不需要讓三者真正連線到同一個聊天室。較實際的做法是使用「共同文件 + 輪次回饋」。

```mermaid
flowchart LR
  B["本文件"]
  B --> C["VS Code Copilot<br/>技術可行性"]
  B --> G["Gemini<br/>產品與 UX"]
  B --> M["Microsoft 365 Copilot<br/>日常使用情境"]
  C --> R["回收意見到本文件"]
  G --> R
  M --> R
  R --> D["列出共識、分歧與 MVP 決定"]
```

建議每次固定傳入：

1. 這份摘要；
2. 本次希望評論的 3–5 個問題；
3. 一個限制，例如「只評論 MVP，不設計完整醫療系統」；
4. 要求輸出「保留、修改、暫緩、原因」；
5. 將結果貼回本文件，不能讓任何 AI 的建議自動成為決定。

## 可直接貼給 Gemini 與 Microsoft 365 Copilot 的提示

```text
以下是 NonBlockingLife（NBL）健康管理 MVP 的設計摘要。
NBL 是本機優先的個人任務與時間管理工具，已有 Project、Scheduled、
Task Pool、Micro Task、Resource 與單一 runningTask。

我們正在設計健康管理第一版：

- Project 是長期、可階層化的範圍或分類。
- Task、Episode、Resource 可用 projectIds 關聯多個 Project。
- Episode 是一段持續狀態，可同時存在多筆 Active Episode。
- Observation 是 Episode 在某個時間點的狀態更新。
- Task Execution Log 與 Health Observation 保持分離。
- 使用者可新增狀況，也可更新既有狀況。
- UI 不要求使用者理解 Episode／Observation 這些技術名詞。
- 目前不要做醫療診斷、穿戴裝置、複雜報表、獨立桌面 Window。
- 既有 projectIds 必須相容，不要求使用者手動 migrate。

請只從一般使用者角度回覆，不要開始實作。

請依序回答：
1. 這個概念中最容易讓一般使用者困惑的是什麼？
2. 「新增狀況／更新狀況」流程能否更少步驟？
3. 症狀復發時，建立新 Episode 與恢復舊 Episode，哪個較自然？
4. 0–10 分數是否容易理解？是否應預設「越高越嚴重」？
5. Overview、Episode Detail、History 是否足夠？哪個可省略？
6. 哪些功能是 MVP 必須，哪些應延後？

輸出格式：
- 保留
- 建議修改
- 可延後
- 每項的一句原因
```

## 推薦的下一輪討論

下一輪不再繼續抽象資料模型，而是只問：

```text
使用者在不舒服的當下，如何用不到 10 秒完成一次更新？
```

測試案例：

1. 第一次頭痛，輸入症狀、程度與位置。
2. 30 分鐘後更新為較緩解。
3. 同時肚子也不舒服。
4. 從頭痛點進相關的吃藥 Scheduled。
5. 完成休息 Task，但頭痛仍未消失。
6. 晚上標記頭痛已結束。
7. 隔天查看昨天的完整歷程。

若這七個案例都能自然完成，這份 MVP 就足夠進入原型或實作階段。
