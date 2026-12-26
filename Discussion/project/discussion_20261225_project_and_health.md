# 思考以 Project 為主的呈現方式

## Related Codes

- [projectTreeUtils.ts](/pwa/src/utils/projectTreeUtils.ts)
- [ProjectTreeView.tsx](/pwa/src/components/ProjectTreeView.tsx)
- [ProjectTreeSelector.tsx](/pwa/src/components/ProjectTreeSelector.tsx)

## [2026-12-25] ychsue

我原本的App 是以 [SelectionCacheTable.tsx](pwa\src\components\tables\SelectionCacheTable.tsx) 為主，
讓使用者由這個 Table 就可以看到可以執行的各個任務或狀態，我把它稱為 task(好像有點不太精確)。
然後，將task 主要分成三種，就是 Scheduled, Task Pool, Micro Task。另外，尚未分類的先放在 Inbox，不需要執行，但有參考價值的，就留在 Resources。

現在，我想開始寫健康(身心)的管理，因為若要達到 NonBlockingLife，除了時間使用外，應該也把身心狀態也考慮進去。(技能或者資源的部分以後再說)
我想，他應該也是以 Project 的方式來呈現。比方

```js
health.body.head.eye
health.body.head.ear
health.body.head.nose
```

現在，我可能有個症狀想要紀錄，這紀錄若有個欄位是projects，就可以將 health.body.head.eye 與 health.body.head.ear 都標進去，這樣就能完整描述症狀的位置。
只是，在以 Project 為主的呈現方式裡，比方在 `health.body.head`，我選擇加入那三種 task 外加 resource時，讓我選擇其中一個，他會列出有哪些 task(類型？) 與他相關，並且與正在進行中的 task。

而這個健康管理感覺上跟Project 管理差不多，怎麼辦呢？我是打算如果是在 Avalonia 的話，就乾脆給她另一個 Window 來呈現， Android 與 PWA 則可能看有甚麼辦法讓使用者不會很難進入那個頁面。

此外，這裡的 running task 顯然與之前的 running task 有些不同，因為，人可能同時肚子不舒服，也頭不舒服，也就是說允許同時好多個這種 running task 並存。然後緩解的程度也不同(存在每個 running task 裡面?)
所以，這當然不能在原本的 SelectionCacheTable 來一起管理，需要為這種類型的想一下該怎麼辦。

所以，這個新的 Window 或 page，我目前想到的是有三個 Tab： Projects, Health, (Health) Status

抱歉，我還沒有很清楚的圖像，請問您有甚麼建議嗎？目前是發想狀態。謝謝，可以記錄在這個檔案裏面。

## [2026-12-25] Copilot 的架構建議

### 先下結論

建議不要把健康管理做成另一個獨立 App，也不要直接把目前的 `Project` 和 `Task` 複製一份。

比較合適的定位是：

- `Project`：描述「此資料屬於哪些分類或關注範圍」。
- `Task`：描述「要執行的行動」，目前維持一次只能有一個 running task。
- `Health Record / Health Episode`：描述身心狀態的觀察或持續中的狀況，允許同時存在多筆。
- `Health Status`：由目前仍在進行的 Episode 與最近紀錄推導出的畫面，不必另外維護一份容易不一致的「狀態表」。

因此，健康功能應該是同一個 NBL 應用中的新領域（domain），共用資料、分類與同步基礎設施，但有自己的資料模型與操作介面。

### `Project` 應該通用，健康樹不等於任務樹

原本的 Project 適合讓任務標示成多個分類，例如同一個任務同時屬於 `NBL` 與 `職涯`。同樣的「階層式、多選分類」能力也很適合身體部位：

```text
health
└─ body
   └─ head
      ├─ eye
      ├─ ear
      └─ nose
```

但 `health.body.head.eye` 比較像一個「分類節點」或「關注對象」，不一定是可執行的 Project。若把這棵樹和工作 Project 混在同一個名稱空間，而且仍把它們都稱為 Project，長期會越來越混淆。

建議下一步先把概念更名為：

```text
Project / Taxonomy / Context
```

其中：

- Task 的欄位可繼續暫稱 `projectIds`。
- 健康紀錄可使用 `areaIds` 或 `contextIds`。
- 兩者可以指向同一棵分類樹上的不同節點，也可以先分別使用不同樹，但 UI 與查詢邏輯共用。

短期若不想大改現有程式碼，可延續使用 `ProjectItem`，但應在節點增加明確的領域，例如：

```typescript
interface ProjectItem {
  id: string;
  name: string;
  parentId?: string | null;
  namespace: "task" | "health" | "shared";
  updatedAt: number;
}
```

這樣會比靠名稱中的 `health.` 前綴辨識可靠，也能讓 UI 預設只顯示 Task 或 Health 的根節點。

### 健康資料不應套用 Task 的執行模型

一筆症狀紀錄與一個 Task 的生命週期不同。健康部分建議至少區分：

```typescript
interface HealthEpisode {
  id: string;
  title?: string;
  areaIds: string[];       // 例如眼睛、耳朵
  startedAt: number;
  endedAt?: number;
  status: "active" | "resolved";
  notes?: string;
  updatedAt: number;
}

interface HealthObservation {
  id: string;
  episodeId?: string;
  areaIds: string[];
  recordedAt: number;
  severity: number;        // 例如 0 到 10
  relief?: number;         // 例如 0 到 10
  symptoms?: string[];
  notes?: string;
  updatedAt: number;
}
```

重要差異如下：

1. `HealthEpisode` 可同時有多筆 active，不是全域單一 running。
2. 「頭不舒服 6、肚子不舒服 3」是兩筆可並存的 Episode。
3. 同一個 Episode 可以附加多個時間點的 Observation，表示加重、未變或緩解。
4. 緩解程度可視為每次觀察的欄位，而不直接覆寫「當前狀態」。
5. `HealthEpisode` 的完成應稱為 `resolved`，不要稱為 Task 的 `End`；這可避免混淆「任務結束」與「症狀消失」。

### 不要把健康狀態塞進 Selection Cache

目前的 `SelectionCacheTable` 本質上是在協調「下一個要做的事情」；其 `runningTask` 是單一焦點、Start/End/Interrupt 的模型。

健康狀態則是：

- 可以同時存在多筆；
- 以時間序列觀察為主；
- 不是由使用者依序執行；
- 不應因新增症狀而中止原本正在執行的 Task。

因此 Selection Cache 不改成「任務加健康狀態」的混合畫面。可以讓首頁或選擇任務時顯示簡短的健康摘要，例如「目前 2 個狀況」，但健康詳細資料與 Task running state 應分開。

### 建議的頁面與導覽

不建議做成 `Projects / Health / Health Status` 三個彼此平行且容易重複的 Tab。

建議主體如下：

```text
Health
├─ Overview
│  ├─ 目前的 active episodes
│  ├─ 最近紀錄
│  └─ 快速新增觀察
├─ History
│  ├─ 依時間檢視
│  └─ 依身體部位檢視
└─ Areas
   └─ 身體部位 / 關注範圍樹的管理
```

其中：

- `Overview` 是目前想像中的 Health Status，但它是查詢結果，不需要獨立狀態來源。
- `History` 保存 Observation 的時間序列。
- `Areas` 才是分類樹管理。
- 依 Project 瀏覽時，節點可顯示「相關 Tasks」與「相關 Health Records」兩個區段，而不是把兩者放在同一份列表。

跨平台只需要同一套路由：

- PWA / Android：Health 為主要導覽的一個入口，手機上可放在 hamburger menu 或 dashboard card。
- Avalonia：Health 可以先只是同一個頁面；等資料量與操作密度確定後，再增加另一個 Window。
- 儲存與路由不要綁定 Window。Window 只是 Desktop 上的呈現方式，不能決定資料模型。

### 查詢與關聯原則

選取 `health.body.head` 時，建議預設：

- 顯示直接標在 `head` 的內容；
- 顯示其子節點 `eye / ear / nose` 的內容；
- 允許切換為「只顯示直接關聯」。

畫面可分為：

```text
Tasks
- 與此範圍相關的 Scheduled / Task Pool / Micro Tasks / Resources

Health
- Active Episodes
- Recent Observations
```

Task 與 Health 共用篩選節點 ID，但不共用表格列或執行流程。

### 實作順序建議

1. **定義語言與 Model**
   - 確定 `Project / Area / Episode / Observation` 的名稱。
   - 保留目前 Task 的單一 running invariant。
2. **先做最小可用的健康紀錄**
   - 快速新增症狀、身體部位、0–10 強度、備註。
   - 能同時保留多筆 active episode。
3. **加入 Health Overview**
   - 顯示 active episodes、最近觀察與已緩解項目。
4. **共用分類樹能力**
   - Tree component 可以共用；資料來源與可選根節點用 namespace 區隔。
5. **加入與 Task 的關聯查詢**
   - 依 Area 顯示健康紀錄與相關任務。
6. **最後才處理同步、穿戴裝置與分析**
   - 健康資料的隱私比一般任務更敏感。
   - 雲端同步應為明確 opt-in，並提供只同步任務、不同步健康資料的控制。

### 我會選擇的第一版

第一版只做：

1. 一個 Health 入口；
2. 一頁 Overview；
3. 新增 Observation；
4. 同時容納多筆 Active Episode；
5. 每筆 Episode 可追蹤多次嚴重程度與緩解程度；
6. 使用 Project tree 的共用 UI，但以 `namespace: "health"` 限制可選節點。

先不要做獨立 Window、複雜的穿戴裝置整合，也先不要讓 Health 進入 Selection Cache。這樣能以最小改動驗證資料模型，之後再決定桌面是否需要第二個 Window。

## [2026-12-25] ychsue：Project 是否也應該跨越 Task 與 Health？

例如：

- 頭痛時，可新增一個 Micro Task 作為當下處置。
- 吃藥可是一筆每天固定時間的 Scheduled。
- 「每天至少跑 5 km」可是一個 Task Pool item。
- 頭痛、吃藥與運動又都可能與健康或特定身體部位有關。

這些資料確實跟 Project 高度相關，而且會讓 Project 看起來不只是任務分類，也不只是分類樹。

## [2026-12-25] Copilot 回覆：把 Project 視為共享 Context，而不是父容器

這個方向是合理的，但建議保留兩個層次，避免 Project 最後變成「什麼都放得進去的大箱子」：

1. **實體（Entity）**：Task、Scheduled、Micro Task、Resource、Health Episode、Health Observation 各自是不同種類的資料。
2. **Context**：Project、身體部位、生活領域等，用來表示不同實體各自關心的是哪個主題。

因此，Project 不必「擁有」這些資料，而是讓多種資料引用相同的 Context：

```text
Context: health.body.head
├─ Health Episode: 頭痛
├─ Micro Task: 找安靜的地方休息
├─ Scheduled: 每天吃藥
└─ Resource: 就醫紀錄或醫囑

Context: health.fitness
└─ Task Pool: 每天至少跑 5 km
```

這比把症狀、處置、排程全部設計成 Project 更清楚。

### 為什麼不能直接把它們都當成 Project 的 children？

若 `Project` 同時具有以下角色：

- 分類節點；
- Task 本身；
- Health Episode；
- Scheduled；
- Resource；
- 資料夾；

就會造成相同名稱但生命週期完全不同。例如 `頭痛` 有嚴重程度與開始/緩解時間，`吃藥` 有提醒時間，`跑 5 km` 有任務執行與完成狀態。若全部塞進同一棵樹，樹的排序、刪除、同步、完成與篩選邏輯都會混在一起。

所以建議：

> Project/Context 是連結點與查詢維度，不是所有資料的父類別。

### 建議的關聯模型

現有 Task 可以繼續使用：

```typescript
interface TaskLikeItem {
  projectIds?: string[];
}
```

Health Episode 也只需要引用 Context：

```typescript
interface HealthEpisode {
  id: string;
  contextIds: string[];
  status: "active" | "resolved";
  startedAt: number;
  endedAt?: number;
}
```

之後若需要描述較強的因果或處置關係，再增加獨立關聯，而不是只靠共用 Project：

```typescript
type RelationType =
  | "related"
  | "helps-with"
  | "caused-by"
  | "treatment-for"
  | "prevents";

interface EntityRelation {
  fromType: "task" | "scheduled" | "resource" | "healthEpisode";
  fromId: string;
  toType: "task" | "scheduled" | "resource" | "healthEpisode";
  toId: string;
  type: RelationType;
  updatedAt: number;
}
```

在第一版則可先只實作 `contextIds` 的弱關聯，不急著建立完整的 Relation 系統。

### Context 與直接關聯的差別

這兩者回答的問題不同：

| 關係          | 回答的問題                     | 例子                              |
| ------------- | ------------------------------ | --------------------------------- |
| 共用 Context  | 這些資料涉及相同主題嗎？       | 頭痛、吃藥、跑步都屬於 `health` |
| 直接 Relation | 這筆資料是為另一筆資料做什麼？ | `找醫生` 是針對 `頭痛` 的處置 |

所以：

- `每天吃藥` 與 `頭痛` 共用 `health`，只是代表相關。
- 若要知道吃藥是否真的是處理某次頭痛，才需要 `treatment-for`。

第一版只以共用 Context 能解決大部分瀏覽與篩選需求，不必一開始要求使用者建立複雜的因果關係。

### 點選 Context 時應該看到什麼

選取 `health.body.head` 後，不應只顯示一份混合列表，而應分組顯示：

```text
health.body.head

健康狀態
- [Active] 頭痛：6/10
- [Recent] 眼睛乾：已緩解

可執行項目
- [Micro Task] 找安靜的地方休息
- [Scheduled] 18:00 吃藥
- [Task Pool] 安排眼科追蹤

參考資料
- [Resource] 就醫紀錄
```

分組的原因是，各組需要不同操作：

- Health Episode：新增觀察、調整嚴重程度、標記 resolved。
- Task：Start / Interrupt / End。
- Scheduled：改時間、提醒、確認執行。
- Resource：開啟、閱讀或編輯。

Project 頁面可以成為跨類型的關聯總覽，但各類型仍保有自己的主要操作頁與資料模型。

### 名稱建議

考慮到目前已經使用 `ProjectItem`，可以分兩階段處理：

1. **短期**
   - 程式碼與資料庫仍叫 `ProjectItem`。
   - 產品上的解釋改為「Project / Context 是共用分類」。
   - Task 與 Health 都可以引用 `projectIds` 或 `contextIds`。
2. **資料模型穩定後**
   - 若通用語意已確認，再逐步將核心名稱改成 `Context`。
   - 不必為了改名而立刻進行破壞性的資料移轉。

### 修正後的第一版原則

因此，Project 與 Health 並沒有衝突，而是：

- Project/Context 負責「關聯與範圍」；
- 各種 Entity 負責「自身的內容與生命週期」；
- Selection Cache 只負責「現在要執行什麼 Task」；
- Health Overview 負責「目前有哪些身心狀態」；
- Context Overview 負責「同一主題下有哪些 Task、Scheduled、Resource 與 Health Records」。

可以先保留 Health 與 Selection Cache 為兩個獨立工作流，但讓使用者從同一個 Project/Context 進入並查看彼此的關聯。這既滿足「頭痛與吃藥、跑步彼此相關」，又不會讓健康狀態變成 Task，或讓 Project 成為無所不包的資料容器。

## [2026-12-25] 用 Mermaid 圖理解這個設計

以下圖都可以貼到 [Mermaid Live Editor](https://mermaid.live/) 查看。這裡先把文字版退到背景，用圖說明最核心的三件事。

### 1. 資料關係圖：Project/Context 只負責「把相關東西連起來」

```mermaid
flowchart TB
  CTX["Context<br/>health.body.head"]

  CTX --> HEALTH["Health Episode<br/>頭痛<br/>6/10"]
  CTX --> MICRO["Micro Task<br/>找安靜的地方休息"]
  CTX --> SCHED["Scheduled<br/>每天 18:00 吃藥"]
  CTX --> POOL["Task Pool<br/>安排眼科回診"]
  CTX --> RES["Resource<br/>醫囑或就醫紀錄"]

  HEALTH -. "之後可加入明確關係" .-> SCHED
```

這張圖的意思不是「吃藥放在頭痛裡面」，而是：

```text
頭痛、吃藥、休息、回診，各自都有自己的資料與操作；
它們都剛好和 health.body.head 有關。
```

也可以把虛線想成比較精確的未來關聯：

```text
Scheduled「每天 18:00 吃藥」
-- treatment-for -->
Health Episode「頭痛」
```

### 2. 使用者流程圖：從 Context 看到分組內容

```mermaid
flowchart LR
  ENTRY["開啟 Project / Context"]
  ENTRY --> HEAD["選擇 health.body.head"]

  HEAD --> STATUS["健康狀態"]
  STATUS --> A1["Active：頭痛 6/10"]
  STATUS --> A2["Recent：眼睛乾，已緩解"]

  HEAD --> ACTIONS["可執行項目"]
  ACTIONS --> B1["Micro Task：休息"]
  ACTIONS --> B2["Scheduled：吃藥"]
  ACTIONS --> B3["Task Pool：眼科回診"]

  HEAD --> REFS["參考資料"]
  REFS --> C1["Resource：醫囑"]
  REFS --> C2["Resource：就醫紀錄"]

  B1 -->|"Start"| SC["Selection Cache<br/>單一 running task"]
  B2 -->|"到點執行"| SC
  B3 -->|"選為下一步"| SC

  A1 -->|"新增觀察"| OBS["Health Observation<br/>8/10、5/10、3/10"]
```

這張圖可以回答之前最容易混淆的問題：

- `Micro Task / Scheduled / Task Pool` 進入 Selection Cache 後，仍是原本的 Task 流程。
- `Health Episode` 不進入 Selection Cache。
- Health Episode 可直接加入 Observation，追蹤症狀變化。
- Context 頁面只是把兩個工作流並列、分組呈現。

### 3. Task 狀態機：一次只能有一個 running task

```mermaid
stateDiagram-v2
  [*] --> Pending
  Pending --> Running: Start
  Running --> Pending: Interrupt
  Running --> Done: End
  Pending --> Done: 直接完成
  Done --> [*]

  note right of Running
    Selection Cache 目前只允許
    一個 Task 同時處於 Running
  end note
```

例如「找安靜的地方休息」是 Task，就走這個狀態機。

### 4. Health Episode 狀態機：可以同時有多筆 active

```mermaid
stateDiagram-v2
  [*] --> Active: 發現新症狀
  Active --> Active: 新增 Observation
  Active --> Resolved: 症狀結束
  Resolved --> Active: 復發

  note right of Active
    可以同時有：
    - 頭痛
    - 肚子痛
    - 眼睛乾
  end note
```

Health Episode 不使用 Start / End，而是：

- `Active`：狀況仍存在。
- 新增 `Observation`：紀錄某個時間點的嚴重程度或緩解程度。
- `Resolved`：症狀已結束。
- `Active` 可再次出現：代表復發。

Observation 可以想成 Episode 的時間軸：

```mermaid
timeline
  title 頭痛 Episode 的觀察紀錄
  09：00 : 開始頭痛 : 嚴重程度 6/10
  10：30 : 吃藥後觀察 : 嚴重程度 4/10
  12：00 : 休息後觀察 : 嚴重程度 2/10
  15：00 : 標記 Resolved : 緩解程度 10/10
```

### 5. 最簡單的整體架構圖

```mermaid
flowchart TB
  subgraph CONTEXT["共用的 Project / Context"]
    H["health.body.head"]
  end

  subgraph TASKFLOW["任務工作流"]
    T1["Micro Task"]
    T2["Scheduled"]
    T3["Task Pool"]
    SC["Selection Cache<br/>單一 running Task"]
    T1 --> SC
    T2 --> SC
    T3 --> SC
  end

  subgraph HEALTHFLOW["健康工作流"]
    E["Health Episode<br/>可多筆 Active"]
    O["Health Observation<br/>時間序列"]
    E --> O
  end

  H --- T1
  H --- T2
  H --- T3
  H --- E

  SC x--x E
```

`SC x--x E` 的意思不是「不能互相知道」，而是：

> Selection Cache 與 Health Episode 不共用 running state，但可以藉由共同 Context 顯示彼此的關聯。

### 一句話版本

如果只記得一件事，可以記：

> **Project/Context 負責「有哪些東西相關」；Task 負責「接著要執行什麼」；Health Episode 負責「目前發生什麼身心狀態」。**

例如：

```text
頭痛
├─ 是一個 Active Health Episode
├─ 和 Context health.body.head 相關
└─ 也和 Scheduled「吃藥」、Micro Task「休息」相關

點「休息」會進入單一 running task 流程；
但「頭痛」仍可獨立維持 Active，兩者不會互相取代。
```

### 圖中不同箭頭的意義

```text
實線 -->  ：主要流程或包含關係
虛線 -.->：較弱或未來才新增的直接關聯
無箭頭 ---：同屬於某個 Context
x--x      ：不共用狀態
```

這套設計不是要建立更多頁面，而是要確保同一個 Context 可以連結不同工作流，並且不強迫所有資料使用同一種狀態機。

## [2026-12-25] Episode、Observation 與 runningTask 的正確類比

### 問：Episode 類比於 Task，Observation 類比於 runningTask，對嗎？

只有第一個類比接近，但第二個不對。

較準確的對照是：

| 健康領域           | 任務領域                      | 說明                         |
| ------------------ | ----------------------------- | ---------------------------- |
| Health Episode     | Task / Project 的一個具體事件 | 都是使用者要追蹤的主要主體   |
| Health Observation | Task Log                      | 都是附著在主體上的時間點紀錄 |
| Active Episode     | 正在進行的狀況                | 可以同時有多筆               |
| runningTask        | 整個 App 的目前執行焦點       | 系統通常只允許一筆           |

所以更好的類比是：

```text
Health Episode  ≈ Task
Health Observation ≈ Task Log
Active Episode ≠ runningTask
```

`runningTask` 本質上不是「任務的一筆紀錄」，而是：

> Selection Cache 目前把哪一個 Task 設成使用者正在執行。

它是全域單一焦點，開始另一個 Task 可能需要先 Interrupt 或 End 原任務。

Episode 則表示「某個狀況目前仍然存在」，例如頭痛仍在、肚子仍不舒服。因為人可以同時頭痛與肚子痛，所以允許多筆 Active Episode 是正常的。

### Episode 與 Observation 的關係

```mermaid
flowchart TB
  EP["Episode<br/>頭痛<br/>2026-12-25 09:00 開始"]

  EP --> O1["Observation<br/>09:00<br/>嚴重程度 6/10"]
  EP --> O2["Observation<br/>10:30<br/>嚴重程度 4/10"]
  EP --> O3["Observation<br/>12:00<br/>嚴重程度 2/10"]
  EP --> O4["Observation<br/>15:00<br/>已緩解<br/>標記 Resolved"]
```

其中：

- Episode 是這次頭痛事件本身。
- Observation 是每次回報頭痛的狀況。
- Observation 不會「取代」Episode。
- Observation 是可累積的時間序列。
- Episode 最後才轉成 `Resolved`。

如果沒有必要建立精確的 Episode，也可以提供「快速觀察」：第一筆 Observation 建立時，系統自動替使用者建立 Episode。這樣不必要求使用者先理解兩個名詞。

## [2026-12-25] 建議的填寫方式

### 原則：預設只問「現在發生什麼？」

使用者進入健康功能時，不應先問：

```text
請建立 Episode 或 Observation？
```

這對使用者太技術化。應先顯示：

```text
現在怎麼樣？

[新增症狀] [更新目前狀況]
```

系統在背後判斷：

- 若是新的不舒服，建立新 Episode，並附上第一筆 Observation。
- 若是既有狀況有變化，新增一筆 Observation 到原 Episode。
- 若目前狀況已結束，新增最後一筆 Observation，並將 Episode 設為 Resolved。

### 新增症狀的最小表單

```text
發生什麼？          [頭痛             ]
位置 / 範圍         [health.body.head > head]
目前程度            0 ───●──── 10
開始時間            [現在             ]
備註（選填）        [                   ]

                                  [儲存]
```

第一版只建議填：

1. 狀況名稱。
2. Context／身體部位。
3. 嚴重程度。
4. 開始時間，預設現在。
5. 備註，選填。

儲存後同時產生：

```text
Health Episode: 頭痛
Health Observation: 09:00，6/10
```

這比要求使用者分別建立兩筆資料更自然。

### 更新既有症狀的快速表單

使用者點選目前 Active 的「頭痛」，只顯示：

```text
頭痛
現在程度  0 ───●──── 10

[變差] [未變] [緩解] [已結束]

備註（選填）
[                  ]

[新增觀察]
```

行為：

- 「變差、未變、緩解」：新增 Observation，Episode 保持 Active。
- 「已結束」：新增 Observation，接著將 Episode 設為 Resolved。
- 不必重複輸入症狀名稱與身體部位。

若要支援更細緻的量測，才在 Observation 增加脈搏、體溫、睡眠、壓力感等欄位，不應在第一版全部放進基本表單。

### 建立與更新流程

```mermaid
flowchart TD
  START["點「現在怎麼樣？」"]
  START --> KIND{"新狀況，還是既有狀況？"}

  KIND -->|"新狀況"| NEW["填症狀、位置、程度"]
  NEW --> CREATE_EP["建立 Episode"]
  CREATE_EP --> CREATE_OBS["建立第一筆 Observation"]
  CREATE_OBS --> ACTIVE["Episode：Active"]

  KIND -->|"既有狀況"| PICK["選擇 Active Episode"]
  PICK --> UPDATE["輸入目前程度與備註"]
  UPDATE --> RESULT{"目前狀況？"}
  RESULT -->|"變差 / 未變 / 緩解"| ADD_OBS["新增 Observation"]
  RESULT -->|"已結束"| LAST_OBS["新增最後一筆 Observation"]
  LAST_OBS --> RESOLVED["Episode：Resolved"]
```

## [2026-12-25] 建議的查看方式

### Health Overview：先看現在

預設頁面不顯示所有歷史 Observation，先顯示目前 Active Episode：

```text
目前狀況

頭痛                         6/10
最近：10:30，比上次緩解
[更新]

肚子痛                       3/10
最近：昨天，持續
[更新]

眼睛乾                       已結束
最近：12/23
```

每張卡片只呈現：

- Episode 名稱。
- 目前程度，取最近一筆 Observation。
- 趨勢：加重、未變或緩解。
- 最後觀察時間。
- 一個「更新」按鈕。

「目前程度」不應另外存一份，應從最近 Observation 算出，避免卡片與歷史紀錄不一致。

### Episode Detail：再看一次狀況的完整歷程

點一筆 Episode 後顯示：

```text
頭痛
Active｜health.body.head
開始：12/25 09:00

6/10 ───────── 4/10 ───── 2/10
09:00          10:30      12:00

關聯內容
- Scheduled：每天 18:00 吃藥
- Micro Task：找安靜的地方休息
- Resource：醫囑

[新增觀察] [標記已結束]
```

此頁可用：

- 折線圖表示嚴重程度。
- 垂直時間軸表示 Observation。
- 註記每次觀察的備註、處置與附件。
- 顯示共用 Context 的相關 Task、Scheduled 與 Resource。

### History：依不同角度查歷史

歷史頁可以提供兩個互相切換的 view：

```text
[依時間] [依位置 / Context]
```

依時間：

```mermaid
timeline
  title "Health History"
  12/21 : "眼睛乾 : 已緩解"
  12/23 : "肚子痛 : 2 次觀察"
  12/25 09：00 : "頭痛開始"
  12/25 12：00 : "頭痛緩解中"
```

依位置／Context：

```mermaid
flowchart TB
  H["health"]
  H --> BODY["body"]
  BODY --> HEAD["head"]
  BODY --> STOMACH["stomach"]
  HEAD --> EYE["eye：1"]
  HEAD --> HEADACHE["headache：3"]
  STOMACH --> ABD["abdominal pain：2"]
```

也就是：

- Health Overview：現在有哪些 Active Episode。
- Episode Detail：某一次狀況的完整 Observation 時間軸。
- History：過去 Episode 的清單與統計。
- Context Overview：某個身體部位或主題相關的 Task、Resource 與 Health。

### 兩個頁面中的「更新」不要混淆

```text
Selection Cache 的 [Start / End / Interrupt]
只改變 runningTask。

Health Overview 的 [更新]
只新增 Health Observation。
```

例如使用者因頭痛而開始「休息」：

```mermaid
sequenceDiagram
  participant U as 使用者
  participant H as Health
  participant S as Selection Cache

  U->>H: 建立或更新 Episode「頭痛」
  H-->>U: 頭痛保持 Active
  U->>S: Start Micro Task「休息」
  S-->>U: 休息成為 runningTask
  Note over H,S: 兩者透過 Context 關聯，但狀態彼此獨立
```

因此，使用者可以一邊維持「頭痛 Active」，同時正在執行「休息」這個 Task。休息結束並不代表頭痛一定消失；頭痛是否結束需要由新的 Observation 明確確認。

### 最務實的第一版 UX

第一版只做以下兩個入口：

```text
[現在怎麼樣？]
→ 新症狀時建立 Episode

[更新目前狀況]
→ 從 Active Episode 新增 Observation
```

以及三個查看層次：

```text
Health Overview
→ 目前有哪些 Active Episode

Episode Detail
→ 這次狀況有哪些 Observation

History
→ 過去有哪些 Episode
```

前端不需要強迫使用者知道 `Episode` 與 `Observation`，但資料庫與未來分析仍保留這兩層。產品介面可以稱為「目前狀況」與「狀況更新」，背後才對應 Episode 與 Observation。

## [2026-12-25] 能不能推廣成「專案健康」？

可以，而且這個延伸很自然。

問題不是「健康 Episode 能不能放到 Project」，而是：

> Episode 與 Observation 本來就可以是通用的狀態追蹤機制，人體健康只是其中一個使用情境。

這個通用概念可稱為：

- `Episode`：某段需要被追蹤的狀態或事件。
- `Observation`：在某個時間點對該 Episode 的觀察或更新。
- `Subject`：這段狀態附著在哪個對象上。

例如：

```text
Subject = 人
Episode = 頭痛
Observation = 12:00，疼痛 2/10

Subject = NBL Project
Episode = 上傳 Microsoft Store 卡住
Observation = 今天仍等待認證，阻塞程度 7/10
```

### 通用模型

```typescript
interface Episode {
  id: string;
  subjectType: "person" | "project" | "skill" | "system";
  subjectId: string;
  contextIds?: string[];
  title: string;
  status: "active" | "resolved";
  startedAt: number;
  endedAt?: number;
  updatedAt: number;
}

interface Observation {
  id: string;
  episodeId: string;
  recordedAt: number;
  score?: number;
  scoreKind?: "severity" | "health" | "confidence" | "blockage";
  note?: string;
  updatedAt: number;
}
```

但第一版不必一次支援這麼多 `subjectType`。可以先用 `domain` 區分顯示語意：

```typescript
type EpisodeDomain =
  | "health"
  | "project"
  | "skill"
  | "system";
```

## [2026-12-25] Project 與 Project Health 的差別

Project 本身表示「一個持續存在的工作範圍」，例如：

```text
Project: NBL
Project: 身體健康
Project: 英文能力
```

Project Health 則表示「這個 Project 在某段期間的狀態」，例如：

```text
NBL
└─ Episode: Microsoft Store 上架阻塞
   ├─ Observation: 12/20，等待審核
   ├─ Observation: 12/23，收到補件要求
   └─ Observation: 12/25，已重新提交
```

因此：

- Project 不等於 Episode。
- Project 是長期 Subject。
- Episode 是這個 Subject 上發生的一段狀態或事件。
- Observation 是 Episode 的歷史更新。
- Project 本身不會因為一個 Episode resolved 就結束。

```mermaid
flowchart TB
  P["Project<br/>NBL"]

  P --> E1["Episode A<br/>Microsoft Store 上架阻塞"]
  P --> E2["Episode B<br/>同步可靠度不足"]
  P --> E3["Episode C<br/>文件已完成"]

  E1 --> O11["Observation<br/>等待審核"]
  E1 --> O12["Observation<br/>重新提交"]
  E2 --> O21["Observation<br/>發現衝突案例"]
  E2 --> O22["Observation<br/>新增測試"]
```

### 不要把 Project Episode 全部當成 Task

某些專案狀態可以由 Task 處理，但狀態本身不等於 Task：

```text
Episode：Microsoft Store 上架阻塞

相關 Task：
- 補齊截圖
- 修改版本號
- 回覆審核問題
```

Task 是「行動」，Episode 是「狀況」。

例如：

```mermaid
flowchart LR
  E["Episode<br/>Microsoft Store 上架阻塞"]

  E --- T1["Task Pool<br/>準備新截圖"]
  E --- T2["Scheduled<br/>明天追蹤審核"]
  E --- T3["Resource<br/>審核回覆"]

  T1 -->|"Start"| SC["Selection Cache<br/>runningTask"]
  T2 -->|"到點執行"| SC
```

完成「準備新截圖」不一定代表 Episode 也結束，因為可能仍在等待審核。因此 Task 狀態與 Episode 狀態要分開。

## [2026-12-25] 四個不同層次，最後才不會混亂

```mermaid
flowchart TB
  C["Context / Project<br/>持續存在的關注範圍"]
  E["Episode<br/>一段狀態或事件"]
  O["Observation<br/>該狀態某時間點的更新"]
  T["Task<br/>為了處理它採取的行動"]

  C --> E
  E --> O
  E --- T
```

例如人體健康：

```text
Context: health.body.head
Episode: 這次頭痛
Observation: 12:00，疼痛 2/10
Task: 找安靜地方休息
```

例如專案健康：

```text
Context: Project NBL
Episode: Microsoft Store 上架阻塞
Observation: 今天重新提交
Task: 補齊商店截圖
```

## [2026-12-25] 同一套 UI 如何同時支援兩者？

可以共用概念與元件，但不同領域使用不同名稱。

| 資料層名稱       | Health UI | Project UI                |
| ---------------- | --------- | ------------------------- |
| Episode          | 身心狀況  | 專案狀態 / Issue / 阻塞點 |
| Observation      | 狀況更新  | 進度更新 / Check-in       |
| Active Episode   | 目前症狀  | 目前風險 / 阻塞           |
| Resolved Episode | 已緩解    | 已排除                    |
| severity score   | 疼痛程度  | 專案健康 / 阻塞程度       |

不建議前端統一都顯示 `Episode`。那是資料模型的名稱，使用者在不同領域可以看到較熟悉的詞：

```text
Health:
目前狀況 → 更新狀況

Project:
專案狀態 → 進度 Check-in
```

### Project Health Overview 範例

```text
NBL 專案健康

[Active] Microsoft Store 上架阻塞       7/10
最後更新：今天 10:30
[Check-in]

[Active] 同步衝突處理                   4/10
最後更新：昨天
[Check-in]

[Resolved] PWA 多 URL 問題
完成：12/21
```

點一個狀態後：

```text
Microsoft Store 上架阻塞

12/20 等待審核
12/23 收到補件要求
12/25 已重新提交

相關 Tasks
- [Done] 補齊商店截圖
- [Pending] 追蹤下一次審核

[新增 Check-in] [標記已排除]
```

這與 Health 頁面幾乎相同，但語意從「症狀」變成「專案風險或進度」。

## [2026-12-25] 專案健康分數不能只當成任務完成率

Project 的 Episode score 可能不是單一 severity，因為不同狀態需要不同測量：

- 健康 Episode：疼痛程度或緩解程度。
- 阻塞 Episode：阻塞程度。
- 進度 Episode：信心程度。
- 品質 Episode：風險程度。
- 心情或壓力：主觀感受。

第一版不要強迫每種 Episode 都有分數。Observation 至少可只紀錄：

```text
時間 + 文字 Check-in + 可選的 0–10 分數
```

分數的語意可在 Episode 建立時選：

```text
追蹤方式
( ) 不使用分數
( ) 越低越好：疼痛、阻塞、風險
( ) 越高越好：健康、信心、完成信心
```

否則 `8/10` 在不同畫面可能被誤解成「變好」或「變糟」。

## [2026-12-25] Episode 是否還應叫成 Project 內的 Issue？

不用急著取代名稱。可以這樣思考：

```mermaid
flowchart LR
  ISSUE["常見名稱<br/>Issue / Risk / Health Event"]
  EP["資料模型<br/>Episode"]
  OBS["資料模型<br/>Observation"]

  ISSUE --> EP
  EP --> OBS
```

- GitHub 等系統已有 Issue、Blocker、Risk 等名稱，但各自都帶有產品特定語意。
- `Episode` 是較中性的共同資料模型。
- UI 可依領域顯示 `症狀`、`阻塞點`、`專案狀態` 或 `Check-in`。
- 不必把 NBL 的 Project Episode 與 GitHub Issue 直接綁死；未來可做同步或連結。

## [2026-12-25] 建議的完整抽象

最後可以整理成一個通用的三層模型：

```mermaid
flowchart TB
  subgraph LONG_LIVED["長期存在"]
    P["Project / Context / Subject"]
  end

  subgraph STATE["持續中的狀態事件"]
    E1["Health Episode"]
    E2["Project Episode"]
    E3["Skill Episode"]
  end

  subgraph HISTORY["時間點更新"]
    O["Observation / Check-in"]
  end

  subgraph ACTION["可執行行動"]
    T["Task / Scheduled / Micro Task"]
  end

  P --> E1
  P --> E2
  P --> E3
  E1 --> O
  E2 --> O
  E3 --> O
  E1 --- T
  E2 --- T
  E3 --- T
```

一句話版本：

> **Project/Context 是長期主體；Episode 是它目前發生的一段狀態；Observation 是狀態的時間點更新；Task 是為了改善或處理該狀態所採取的行動。**

所以你說的「Episode 是專案的健康」大方向是對的，但更準確地說：

```text
Project 可以有多個 Episode；
某些 Episode 在描述這個 Project 的健康、風險或阻塞。
```

### 實作上的收斂

建議：

1. 第一版仍只做 Health domain，降低 UX 與需求變動。
2. 資料模型避免把欄位硬編碼成 `pain`，改保留 `domain`、`scoreKind` 或中性 `score`。
3. `Episode / Observation` 的底層元件先做成可重用的概念，但不必立即提供 Project Health UI。
4. 等人體健康流程穩定後，Project 頁面只需增加 `Project Check-ins` view。
5. 同一個 Project 可以有多筆 Active Episode，且每筆都各自連結相關 Task。

如此既能先解決健康需求，又保留未來擴展到 Project、Skill 或其他狀態管理的空間。

## [2026-12-25] 已有 `projectIds` 與通用 Context 的相容方案

目前資料模型中，`projectIds` 主要已出現在 Scheduled 與 ICS 相關資料；Task Pool 還有較舊的單值 `project`，Micro Task 與 Resource 尚未具有一致的 Project 關聯。

這不是互相衝突，而是表示 Project 已經從 Schedule 的專用篩選欄位，逐漸變成跨資料的共用分類。正確做法是相容演進，而不是要求使用者重新整理資料。

### 結論：不要強迫 migrate，也不要現在重新命名欄位

建議繼續保留：

```typescript
projectIds?: string[];
```

把它定義為：

```text
此資料關聯到哪些 Project / Context。
```

不需要現在把所有程式碼都改成 `contextIds`。改名只會新增同步風險，對使用者沒有直接好處。

未來若仍希望概念更清楚，可以在 UI、文件與新程式碼使用 `Context`，資料層則暫時保留 `projectIds`。

```mermaid
flowchart LR
  UI["UI 名稱<br/>Project / Context"]
  DATA["持久化欄位<br/>projectIds"]
  FUTURE["未來正式名稱<br/>contextIds"]

  UI --> DATA
  DATA -. "之後再版本化轉換" .-> FUTURE
```

### 第一階段：擴充可選欄位，不修改既有資料

讓所有可分類的資料都支援相同欄位：

```typescript
interface ProjectContextLink {
  projectIds?: string[];
}

interface TaskPoolItem extends ProjectContextLink {
  // ...
}

interface ScheduledItem extends ProjectContextLink {
  // ...
}

interface MicroTaskItem extends ProjectContextLink {
  // ...
}

interface ResourceItem extends ProjectContextLink {
  // ...
}
```

健康與未來專案狀態也可使用相同欄位：

```typescript
interface Episode extends ProjectContextLink {
  id: string;
  // ...
}
```

這是非破壞性的，因為舊資料：

- `projectIds` 不存在時，視為 `[]`；
- 原本 Scheduled 的值可原樣繼續使用；
- 已同步的資料不需要刪除或重建；
- 舊 App 仍可讀取原有欄位，忽略新欄位；
- Dexie / JSON object 可在後續新增屬性。

但要保留一個重要限制：

```text
新 App 可以讀舊資料；
舊 App 不能保證能同步處理新資料型態。
```

因此跨裝置同步時，若舊版仍會覆寫同一筆記錄，需先以相容讀寫方式處理，或要求所有裝置更新到共同版本。這是版本相容，不是要求使用者手動清資料。

### 第二階段：統一讀取介面

所有 UI 不要各自直接判斷欄位，建立一個唯一的正規化函式：

```typescript
function getProjectIds(
  item: {
    projectIds?: unknown;
    contextIds?: unknown;
    project?: unknown;
  },
): string[] {
  const ids =
    Array.isArray(item.contextIds)
      ? item.contextIds
      : Array.isArray(item.projectIds)
        ? item.projectIds
        : typeof item.project === "string"
          ? [item.project]
          : [];

  return [...new Set(ids.filter(
    (id): id is string => typeof id === "string" && id.length > 0,
  ))];
}
```

建議的優先順序：

```text
contextIds > projectIds > legacy project
```

這裡不能只讀取 `project` 名稱當作 ID。Task Pool 的舊 `project` 可能是文字，可能是 ID，也可能是舊使用者自訂值，所以需要分類處理：

```typescript
type LegacyProjectResolution =
  | { kind: "id"; id: string }
  | { kind: "name"; name: string }
  | { kind: "unknown"; value: string };
```

只有能可靠對應到既有 Project 時才轉成 ID；無法判斷的資料保留原值，或在 UI 提供「整理舊分類」提示，不要猜測。

### 第三階段：背景 Lazy Migration

不需要彈出「請立即遷移」對話框。可在使用者讀取或編輯該筆資料時才轉換：

```mermaid
flowchart TD
  READ["讀取一筆資料"]
  READ --> VALID{"已有 projectIds？"}
  VALID -->|"是"| USE["原樣使用"]
  VALID -->|"否"| LEGACY{"有 legacy project？"}
  LEGACY -->|"否"| EMPTY["視為 []"]
  LEGACY -->|"可確認對應"| UPDATE["寫回 projectIds"]
  LEGACY -->|"無法確認"| KEEP["保留原資料並提示可整理"]
```

例如使用者編輯 Task Pool 項目時：

1. 從 `project` 解析可確認的 Project ID。
2. 更新 `projectIds`。
3. 建議先不要刪除舊 `project`。
4. 在兩代欄位都穩定一段時間後，才考慮停止寫入舊欄位。

這種 lazy migration 的優點是：

- 開啟 App 不會突然處理全部資料。
- 只在需要時修改一筆。
- 不需要先要求使用者備份或重置。
- 即使部分舊資料無法自動判斷，也不會遺失內容。
- 後續同步只傳一般 update，不需要特殊的使用者操作。

### 是否需要資料庫版本 migration？

需要增加 Dexie version，但不必立即執行全面資料改寫。

Dexie version 的用途是：

```text
加入新 object stores：
- episodes
- observations

加入必要索引：
- episodes: id, subjectType, subjectId, status, startedAt, updatedAt
- observations: id, episodeId, recordedAt, updatedAt

不修改現有 projectIds 值。
```

如果只是把 `projectIds` 加到既有 Item interface，資料本身不需要 migration；optional field 會自然相容。

不要只因為欄位名稱含 `Ids` 就把它加入 Dexie 的 compound/multiEntry index。NBL 現有資料量下，第一版可以先在記憶體中篩選 Context。只有 Context 查詢真正變慢時，才加入 normalized relation table。

### 什麼時候應改成獨立關聯表？

有兩種設計層次：

```text
projectIds: string[]
→ 簡單、多重分類、第一版最容易實作

entity_contexts
→ 大量查詢、跨型態搜尋、Context metadata 時較完整
```

獨立關聯表可設計為：

```typescript
interface EntityContextLink {
  id: string;
  entityType:
    | "taskPool"
    | "scheduled"
    | "microTask"
    | "resource"
    | "episode";
  entityId: string;
  projectId: string;
  updatedAt: number;
}
```

但現在不建議立刻使用，原因是：

- Task 表仍直接使用 `projectIds`。
- Supabase 與 GAS 目前也以一筆 entity JSON 為主。
- 關聯表會增加同步、刪除與衝突處理。
- 尚未證明陣列查詢成為效能瓶頸。

之後若要導入 `entity_contexts`，也可再由既有 `projectIds` 背景產生，不必丟掉已輸入的資料。

### 同步端如何相容

建議採 read-tolerant / write-backward-compatible：

```mermaid
flowchart LR
  OLD["舊資料<br/>沒有 projectIds"]
  NEW["新資料<br/>projectIds"]
  R["讀取端"]
  W["寫入端"]

  OLD --> R
  NEW --> R
  R -->|"缺值視為 []"| W
  W -->|"保留既有欄位"| NEW
```

具體規則：

1. Pull 時缺少 `projectIds` 不視為錯誤。
2. 正規化後的查詢使用 `getProjectIds()`。
3. Push 原封保留遠端未知欄位；不要建立新的完整 object 覆寫掉其他欄位。
4. 只有該資料被使用者編輯時，才補入 `projectIds`。
5. `projectIds` 指向不存在的 Project 時，不立刻刪除 ID，UI 顯示「已刪除或尚未同步的 Context」。
6. 不要把空陣列與 `undefined` 作為「清除另一端欄位」的隱含指令；衝突處理必須明確。

### 建議的 migration marker

可在 `global_settings` 記錄功能層版本，但不把它當成使用者操作：

```text
context_model_version: 1
```

它代表「程式具備辨識 legacy project 的能力」，不代表所有資料已經被改寫。

若需要追蹤單筆，寫入可選 metadata：

```typescript
interface ItemMigrationMetadata {
  schemaVersion?: number;
}
```

第一版甚至可不寫 marker；以欄位存在與否判斷即可。

### 實際建議順序

1. 保留 `projectIds`，不要改成 `contextIds`。
2. 新增共用 `getProjectIds()` 與 `ProjectContextLink` type。
3. 把 `projectIds` 擴充到 Task Pool、Micro Task、Resource。
4. UI 與查詢改用 helper，不直接假設欄位存在。
5. 新增 `episodes`、`observations` table，先讓 Health 使用。
6. 對舊 Task Pool `project` 採 lazy migration。
7. 同步程式對缺欄位、無效 ID 與舊版本資料容錯。
8. 只有當跨型態查詢真正變慢時，才考慮 `entity_contexts`。

### 最終判斷

不採用：

```text
要求使用者 migrate
或
強迫把 projectIds 改名為 contextIds
```

採用：

```text
保留 projectIds
擴充適用型態
集中正規化讀取
背景 lazy migration
未來才考慮 normalized relation table
```

這樣既不破壞 Scheduled 與 ICS 的既有資料，也能讓 Project / Context 慢慢成為整個 NBL 的共用關聯維度。

## [2026-12-26] Project 是否就是 Subject + Episode 的樹？

這個想法有道理，而且比前面把 Project、Context、Subject 完全分開來講更接近 NBL 原本的使用方式。

目前的 `ProjectItem.parentId` 實際上表達的不是只有「工作專案」，而是：

```text
這個項目位於哪個更大的範圍裡？
```

這個範圍可以是：

- 工作專案；
- 部門；
- 身體部位；
- 人生領域；
- 時期，例如 2026 Q1；
- 或任何使用者自定義的分類。

所以 Project 可以視為一棵「關注範圍樹」：

```text
生活
├─ 健康
│  ├─ 身體
│  │  ├─ 頭部
│  │  └─ 胃部
│  └─ 心理
└─ 工作
   └─ NBL
      └─ Microsoft Store
```

這棵樹的根節點確實接近前面說的 Subject，以下節點則可以包含不同層次的 Subject、Context 或長期主題。

### 原始想法中正確的部分

以下類比是合理的：

```text
Project / Subject / Episode 層
→ 表示值得被追蹤的東西

Observation 層
→ 表示某個時間點留下的一筆紀錄
```

例如：

```text
NBL（Project / Subject）
└─ Microsoft Store 上架（Project 狀態範圍）
   ├─ Observation：收到補件要求
   ├─ Observation：重新提交
   └─ Observation：通過審核
```

或：

```text
健康（Project / Subject）
└─ 頭痛（Episode）
   ├─ Observation：09:00，6/10
   ├─ Observation：10:30，4/10
   └─ Observation：12:00，已緩解
```

這裡真正重要的不是所有節點是否都叫 Episode，而是：

> 上面的樹描述「要關注什麼」，Observation 則記錄「在某個時間發生了什麼變化」。

### 需要補上的關鍵區分：分類與事件不是完全相同

Project 樹目前每筆資料只有一個 `parentId`，所以它比較像：

```text
樹、資料夾、階層式範圍
```

但 Google Drive 中「標籤」或 Project 可被多個項目引用，這比較像：

```text
多對多標示、分類或 Context
```

例如同一個「頭痛」紀錄可能同時涉及：

- 頭部
- 眼睛
- 睡眠不足

如果只用單一 `parentId`，它只能選一個父節點。其餘關係需要用 `projectIds` 補上：

```text
parentId
→ 定義 Project 節點在樹上的位置

projectIds
→ 讓 Task、Episode、Resource 等資料引用多個節點
```

所以：

```typescript
interface ProjectItem {
  id: string;
  name: string;
  parentId?: string | null;
  // 其他欄位...
}

interface TrackableItem {
  projectIds?: string[];
}
```

`parentId` 與 `projectIds` 回答不同問題：

| 欄位                     | 問題                                                |
| ------------------------ | --------------------------------------------------- |
| `ProjectItem.parentId` | 這個分類節點在樹上的哪裡？                          |
| `Entity.projectIds`    | 這個 Task、Episode 或 Resource 與哪些分類節點相關？ |

這也解釋為什麼 Episode 不一定需要真的變成 `ProjectItem`。即使 UI 將它顯示在 Project 樹下，儲存時也可以只是引用該 Project 的一筆資料。

### 需要補上的第二個區分：Definition 與 Instance

有些節點是長期存在的分類或主題：

```text
健康
頭部
頭痛
Microsoft Store
```

有些則是發生過的一次事件：

```text
2026-12-25 這次頭痛
2026-12-20 到 12-25 的上架阻塞
```

可以把這分成：

```text
Template / Topic
→ 一種可重複發生的主題或類型

Episode / Instance
→ 某一次實際發生的狀態區間

Observation
→ 該次事件中的時間點紀錄
```

```mermaid
flowchart TB
  TOPIC["Topic: 頭痛"]
  TOPIC --> E1["Episode A<br/>12/25 09:00–15:00"]
  TOPIC --> E2["Episode B<br/>12/28 20:00–21:30"]
  E1 --> O1["Observation<br/>09:00 6/10"]
  E1 --> O2["Observation<br/>12:00 2/10"]
```

如果不保留 Topic 與 Episode 的區分，第二次頭痛會無法清楚回答：

- 這是同一次頭痛的更新；
- 還是新的復發；
- 或只是另一種頭痛分類。

因此可以讓 Project 節點表示 Topic，但每次實際發生仍建立 Episode。

### Task、Episode、Observation 的修正版類比

Task 與 Episode 不是完全相同，但與 Observation 的類比方式很接近：

```mermaid
flowchart LR
  T["Task Definition<br/>每天吃藥"]
  R["Task Run<br/>今天 18:00 吃藥"]
  L["Log<br/>開始、完成、打斷"]

  T --> R
  R --> L
```

```mermaid
flowchart LR
  E["Episode<br/>這次頭痛"]
  O1["Observation<br/>09:00 6/10"]
  O2["Observation<br/>12:00 2/10"]

  E --> O1
  E --> O2
```

更精確的說法是：

| 概念         | Task 系統              | 狀態追蹤系統      |
| ------------ | ---------------------- | ----------------- |
| 長期範圍     | Project                | Project / Subject |
| 事項定義     | Task                   | Episode Topic     |
| 一次實際發生 | Task Run / runningTask | Episode           |
| 時間點紀錄   | Task Log               | Observation       |

所以原來說 `Task ≈ Episode`，可以在瀏覽與分類層次成立；但在執行層次，更接近：

```text
Task Run ≈ Episode
Task Log ≈ Observation
```

不過 Task 與 Episode 仍有一個本質差異：

- Task 表示使用者「打算做什麼」；
- Episode 表示某個對象「發生了什麼狀態」。

即使兩者都能有時間點紀錄，也不必共用同一份狀態機。

### 把你的想法整合進 UI，但不必把所有節點存成同一表

你的樹狀想像可以完全保留：

```text
Project tree
├─ Tasks
├─ Episodes
├─ Resources
└─ 相關內容
```

例如：

```mermaid
flowchart TB
  NBL["Project: NBL"]
  STORE["Project: Microsoft Store"]
  EP["Episode: 目前上架阻塞"]
  T["Task: 補齊截圖"]
  OBS["Observations: 審核、補件、重新提交"]
  RES["Resource: 審核信件"]

  NBL --> STORE
  STORE --- EP
  STORE --- T
  STORE --- RES
  EP --> OBS
```

這可以是同一個畫面，使用者感覺所有東西都在 Project 下；但底層仍是不同資料型態。

這種方式是：

> 資料庫依型態分表，UI 依關係統一呈現。

好處是：

- Project 樹可以繼續維持簡單的 `parentId`。
- 不用把所有欄位塞進 `ProjectItem`。
- Task、Episode、Observation 可各自同步。
- 刪除 Project 不必連帶刪除 Task 的執行紀錄。
- Project UI 可以聚合顯示不同型態。
- 未來仍能把 Project 下的 Episode 顯示成 sub-episode。

### 建議保留的詞與概念

可以把模型整理為：

```text
Project
→ 使用者建立、可階層化的長期主題與範圍

Membership / Context
→ 其他資料與哪些 Project 有關

Episode
→ 某個主題下一次實際發生、持續一段時間的狀態

Observation
→ Episode 在某個時間點的紀錄

Task
→ 為處理或推進 Project/Episode 所採取的行動
```

這保留了原本「Project 裡有 sub-project」的直覺，但不強迫所有實際紀錄都變成 Project 節點。

## [2026-12-26] 修正後的一句話模型

> Project 是一棵使用者自建的長期主題樹；Task、Episode 與 Resource 可以引用樹上的一個或多個節點；Episode 描述一次持續事件，Observation 描述該事件的時間點紀錄。

或以你原本的說法補充：

```text
Project 的頂層可以是 Subject。
Project 的子節點可以是 Context、Topic 或 Sub-project。
Episode 是其中某個主題的實際發生實例。
Observation 是該實例的 log。
```

這個想法沒有根本錯誤。最重要的改良不是否定 Project，而是：

1. 保留 `parentId` 作為「樹的位置」。
2. 保留 `projectIds` 作為「資料的多重關聯」。
3. 只有長期存在的節點存進 Project 樹。
4. 一次性的 Episode 與 Observation 分別保存。
5. UI 可將它們聚合顯示成 Project 下的內容。
6. Task 不和 Episode 共用狀態，但可關聯到同一個 Project。

## [2026-12-26] 若 Task 像 Google Drive File，Observation 應該怎麼理解？

這個類比可以讓整個模型更清楚：

```text
Project = 標籤、分類或資料夾範圍
Task    = 一個具體的主體／檔案
Episode = 一段需要追蹤的狀態
Log     = 對某個主體留下的紀錄
```

在這個比喻中：

- Task 可以像一般 file，只是被紀錄與管理。
- Task 也可以像 script，擁有 running、completed 等執行狀態。
- Episode 比較像一個正在被持續觀察的 file。
- Observation 是使用者對 Task、Episode 或 Project 當下狀態留下的觀察。

所以答案是：

> Task 當然可以有 Observation；但 Task 的 Observation 與 Execution Log 是不同類型的紀錄。

## [2026-12-26] 兩種 Log：Execution 與 Observation

### Execution Log

Execution Log 回答：

```text
這個 Task 發生了什麼操作？
```

例如：

```text
09:00 START
09:15 INTERRUPT
09:30 RESUME
09:45 END
```

它主要由 App 或操作流程產生，描述 Task 的執行事件。

### Observation Log

Observation Log 回答：狀態、感受、結果與環境觀察

```text
使用者此刻觀察到了什麼？
```

例如對 Task「每天跑 5 km」：

```text
12/25：跑完 5.2 km，膝蓋有點不舒服
12/26：只跑 3 km，今天睡眠不足
12/27：狀態很好，想增加到 6 km
```

這不是 Execution Log 的 START／END，而是對 Task 或 Task Run 的狀態、感受、結果與環境觀察。

```mermaid
flowchart TB
  TASK["Task<br/>每天跑 5 km"]

  TASK --> EXEC["Execution Log"]
  EXEC --> E1["12/26 18:00 START"]
  EXEC --> E2["12/26 18:40 END"]

  TASK --> OBS["Observation Log"]
  OBS --> O1["跑了 3 km"]
  OBS --> O2["膝蓋不適 2/10"]
  OBS --> O3["今天狀態比昨天好"]
```

同一個 Task 可以同時有：

- 執行時間；
- 完成與否；
- 跑了幾公里；
- 身體感受；
- 想下次調整什麼。

## [2026-12-26] Observation 不一定只屬於 Episode

前面把 Observation 固定放在 Episode 下，是為了先把健康流程講清楚。但進一步抽象後，Observation 可以附著在多種主體：

```mermaid
flowchart TB
  O["Observation"]

  E["Episode"] --> O
  T["Task"] --> O
  P["Project"] --> O
  R["Resource"] --> O
  M["Task Run"] --> O
```

例如：

| Observation 附著對象 | 範例                           |
| -------------------- | ------------------------------ |
| Episode              | 頭痛現在是 4/10                |
| Task                 | 這個運動計畫最近讓膝蓋不舒服   |
| Task Run             | 今天這次跑步只完成 3 km        |
| Project              | NBL 目前最主要的風險是同步衝突 |
| Resource             | 這份醫囑已過期，需要更新       |

所以 Observation 不是 Task、Episode 或 Project 裡的唯一特產，而是：

> 對任何主體某個時間點的主觀或客觀紀錄。

## [2026-12-26] 最小可行的資料關係

Observation 建議使用 polymorphic target：

```typescript
type ObservationTargetType =
  | "project"
  | "task"
  | "taskRun"
  | "episode"
  | "resource";

interface Observation {
  id: string;
  targetType: ObservationTargetType;
  targetId: string;
  recordedAt: number;
  kind?: "note" | "measurement" | "status" | "feeling" | "check-in";
  value?: unknown;
  score?: number;
  note?: string;
  projectIds?: string[];
  updatedAt: number;
}
```

第一版不一定要真的支援所有 `targetType`，但欄位不要預設為 `episodeId`，以免之後改不動。至少可以預留：

```text
targetType + targetId
```

而不是：

```text
episodeId
```

對健康而言：

```text
targetType = episode
targetId = 某次頭痛的 ID
```

對每天跑步而言：

```text
targetType = taskRun
targetId = 今天這次跑步的 ID
```

若尚未替每次 Task 建立正式 Task Run，也可先記到 Task 本身，UI 顯示為該 Task 的 Check-in。

## [2026-12-26] Execution、Observation、Episode 的完整比較

```mermaid
flowchart TB
  P["Project / Tag<br/>這件事屬於什麼範圍"]
  E["Episode<br/>某段持續狀態"]
  T["Task<br/>要做的行動或可重複事項"]
  R["Task Run<br/>某次實際執行"]

  X["Execution Log<br/>Start / Interrupt / End"]
  O["Observation<br/>使用者觀察到的狀態或結果"]

  P --- E
  P --- T
  T --> R
  R --> X
  R --> O
  E --> O
  P --> O
```

三者的關係是：

| 資料          | 誰產生               | 回答什麼問題               |
| ------------- | -------------------- | -------------------------- |
| Execution Log | App 的操作流程       | 何時開始、停止、完成？     |
| Observation   | 使用者或裝置         | 當時觀察到什麼狀態或結果？ |
| Episode       | 使用者建立或自動建立 | 哪一段持續事件需要被追蹤？ |

例如跑步：

```text
Task：每天跑 5 km
Task Run：12/26 的跑步
Execution Log：18:00 Start，18:40 End
Observation：
- 完成 3 km
- 膝蓋不適 2/10
- 體感疲勞
```

例如頭痛：

```text
Episode：12/25 的頭痛
Observation：
- 09:00，6/10
- 12:00，2/10
- 15:00，Resolved
Task：找安靜的地方休息
Execution Log：該 Task 的開始與結束
```

## [2026-12-26] 不必把所有東西都抽象成 Observation

雖然 Observation 可以附著在很多主體，但不是所有歷史資料都要改叫 Observation。

```text
不建議：
把 Start / End / Interrupt 也改名成 Observation

建議：
Execution Log 保留它自己的明確事件型別；
Observation 只保存「狀態、結果、感受、量測或備註」。
```

原因是：

- Execution Log 有嚴格的流程與 runningTask 計算；
- Observation 主要描述內容，不控制 Task 是否正在執行；
- 未來分析「執行了多久」與「觀察到多不舒服」是不同查詢；
- 分開後可以避免新增觀察意外改變 runningTask。

## [2026-12-26] 使用者不需要看到這些抽象名稱

同一個底層 Observation，可依附著對象顯示不同名稱：

| 附著對象       | UI 名稱            |
| -------------- | ------------------ |
| Health Episode | 狀況更新           |
| Task Run       | 執行回饋           |
| Task           | Check-in           |
| Project        | 專案健康／進度更新 |
| Resource       | 使用筆記           |

例如 Task Detail 可以有：

```text
Task：每天跑 5 km

[Start]

執行紀錄
- 12/26：40 分鐘，Completed
- 12/25：35 分鐘，Completed

Check-ins
- 12/26：膝蓋不適 2/10，今天只跑 3 km
- 12/25：狀態良好
```

Health Detail 則顯示：

```text
Episode：這次頭痛

狀況更新
- 09:00：6/10
- 12:00：2/10
- 15:00：已緩解
```

使用者看到的是符合情境的名稱，不必學會 `polymorphic target` 或 `Observation`。

## [2026-12-26] 對 NBL 的新抽象邊界

可把整個系統收斂成：

1. **Project**
   - 使用者自建的階層式範圍與分類。
2. **Trackable Entity**
   - Task、Episode、Resource 等可追蹤主體。
3. **Execution Log**
   - 僅用於 Task 的 Start／Interrupt／End 等執行事件。
4. **Observation**
   - 任意主體在某個時間點的狀態、結果、量測或主觀回報。
5. **Relation**
   - `projectIds` 等跨主體關聯。

```text
Project 定義範圍
Entity 定義主體
Execution Log 定義執行
Observation 定義觀察
```

一句話版本：

> Task、Episode、Project 都可以被觀察；只有 Task Run 需要 Execution Log。

這樣就不必繼續為每種主體發明一整套不同 Log：

```text
Task Log
Episode Log
Project Log
Health Log
```

而是提供共同的 Observation 能力，UI 再依情境稱為 Check-in、狀況更新或專案進度。

### 仍建議分階段實作

1. 先讓 Health Episode 支援 Observation。
2. 新增 Task／Task Run 的「Check-in」入口，重用 Observation table。
3. 讓 Project Overview 聚合其 Episodes、Tasks 與最近 Observations。
4. 保留既有 Task Execution Log，不做資料合併。
5. 未來才加入 Resource Observation 與更多量測型別。

這樣抽象已經足夠，但實作仍可以從最小範圍開始。
