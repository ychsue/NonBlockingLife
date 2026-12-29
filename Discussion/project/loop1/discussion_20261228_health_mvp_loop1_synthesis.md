# Health MVP Loop 1 綜整

## 文件狀態

- 日期：2026-12-28
- 基準：[discussion_20261226_health_mvp.md](../discussion_20261226_health_mvp.md)
- 輸入：
  - [gemini_feedback_on_health_mvp.md](./gemini_feedback_on_health_mvp.md)
  - [ms365_feedback_on_health_mvp.md](./ms365_feedback_on_health_mvp.md)
- 用途：整理第一輪共識、修訂建議與待決事項。
- 狀態：**綜整草案，尚未核准為最終規格**。

原始 MVP 文件應保留在 Git 歷史作為 Loop 0 基準。使用者確認本文件中的決策後，再更新
MVP 文件為下一版，而不是直接覆寫 feedback 原文。

## Loop 1 結論

兩份回饋沒有否定原 Health MVP 的方向，而是將它收斂為：

> 使用者先記錄 Observation；可選擇增加判斷；接著可以使用既有 Action／Task 流程，
> 但 Observation、Assessment 與 Execution Log 彼此不混用。

```mermaid
flowchart LR
  O["Observation<br/>觀察到什麼"]
  A["Assessment<br/>我如何解讀"]
  T["Task / Scheduled<br/>要採取什麼行動"]
  X["Execution Log<br/>實際何時執行"]
  E["Episode<br/>組織相關 Observation"]

  E --> O
  O -. "可選" .-> A
  O -. "可直接關聯" .-> T
  A -. "可關聯" .-> T
  T --> X
  O -. "不自動改變" .-o X
```

這個循環是：

```text
Observe
→ optionally Assess
→ optionally Choose / Act
→ Observe
```

三者都不是必經步驟，避免 NBL 反而讓使用者記錄時被流程阻塞。

## 第一輪共識

以下建議在兩份回饋與原 MVP 中方向一致：

1. Health 留在 NBL，不另開獨立 App。
2. Health 有自己的 View，但共享既有 Project、Task、Scheduled 與 Resource。
3. Episode／Observation 與 `runningTask`／Execution Log 分離。
4. 完成休息 Task 不會自動把頭痛標記為結束。
5. 同時允許多筆 Active Episode。
6. `projectIds` 保持相容，不要求使用者手動 migrate。
7. 健康資料本機優先，雲端同步採獨立 opt-in。
8. UI 不要求使用者理解 Episode、Observation 等技術名詞。
9. 不做 AI 診斷、自動醫療處置或複雜因果判斷。
10. 先縮小輸入步驟，再建立精緻分析功能。

## 建議修訂原 MVP

### 1. 分數改成選填

原 MVP 將 0–10 視為基本欄位；Loop 1 建議改成可省略。

使用者至少應能使用下列任一方式儲存：

```text
只寫備註
備註 + 程度
只選「變差／未變／緩解／已結束」
```

Health MVP 的分數方向先固定為：

```text
0–10，越高越嚴重
```

不要求使用者在 severity 與 relief 間切換。

建議：

```text
採納：分數選填
採納：固定「越高越嚴重」
延後：建立時選擇 scoreKind
延後：通用 Metric 平台
```

### 2. 復發預設建立新 Episode

原 MVP 對復發保留兩種方案。Loop 1 建議固定預設：

```text
再次發作 → 建立新 Episode
```

只在同日誤按「已結束」等明確情況，Episode Detail 提供：

```text
重新開啟
```

這能保留病程切分，避免一個超長 Episode 包含多次分開的事件。

建議：

```text
採納：復發預設新 Episode
採納：保留誤操作用的「重新開啟」
```

### 3. History 合併進 Overview

不必為 MVP 先增加第三個主要頁面。建議只有兩個核心 View：

```text
Health Overview
├─ Active
├─ All / Active / Resolved filter
└─ Recent / History list

Episode Detail
└─ Observation timeline
```

建議：

```text
採納：Overview + Episode Detail
延後：獨立 History page
```

### 4. 加入近期常用快速輸入

不舒服或低專注時，打字成本比資料完整度更重要。

新增一個 lightweight 快速輸入方式：

```text
最近常用
[頭痛] [肚子痛] [眼睛乾]

快速程度
[稍微] [普通] [嚴重]

或自訂 0–10
```

選擇常用項目時也可自動帶入：

- 預設 Project／身體部位；
- 最近使用的程度入口；
- 預設時間為現在。

建議：

```text
採納：最近常用症狀 chips
採納：時間預設現在
採納：支援事後補記
```

是否自動帶入 Project 尚需避免使用者在不同情境重複沿用錯誤分類。

### 5. 不要求先建立 Project 才能記錄

Project 是分類，不應成為健康輸入的阻塞。

建議的新建流程：

```text
症狀 + 時間 + 選填程度
→ 儲存
→ 之後再補 Project
```

或者讓身體部位成為更快的建議標籤，不強迫使用者從完整 Project 樹選取。

建議：

```text
採納：projectIds 選填
待評估：身體部位是否需要獨立欄位
待評估：是否只在正式建立 Project 時才提供樹狀編輯
```

### 6. Episode Detail 回答醫師可能關心的三件事

Episode Detail 應能一眼回答：

1. 何時開始？
2. 過程如何變化？
3. 做過哪些處置？

```text
開始
09:00 頭痛 6/10

變化
12:00 頭痛 2/10

處置
10:30 吃藥
10:45 開始休息 Task
```

這只是紀錄與摘要，不代表 App 進行診斷。

建議：

```text
採納：時間軸顯示關聯 Task／Scheduled
可延後：看診友善匯出
延後：AI 或外部分析模板
```

## 新增的 Assessment 概念

Microsoft 365 Copilot 建議增加 `Assessment`：

| 概念 | 回答的問題 |
| --- | --- |
| Observation | 當時觀察到什麼？ |
| Assessment | 使用者／系統如何解讀？ |
| Action / Task | 接下來要做什麼？ |
| Execution Log | 實際執行了什麼？ |

例如：

```text
Observation：頭痛 6/10，昨晚只睡 4 小時
Assessment：可能與睡眠不足相關，但尚未確定
Action：今晚提早休息
```

Assessment 不應塞進 Observation 的 `note`，因為：

- 同一批觀察可能有多種、互相衝突的解讀；
- 未來 AI、系統與使用者都可能產生 Assessment；
- Assessment 必須保留證據來源；
- 使用者可直接建立 Task，不必先有 Assessment；
- Assessment 不應自動改變 `runningTask`。

### 建議的 MVP 決策

從 UX 角度，原始 MVP 不需要完整 Assessment 平台。

從資料模型角度，也不能把它永久塞進 Observation。

因此建議：

```text
資料模型：保留獨立 Assessment Entity 的設計空間
Health MVP UI：先只保留「我的判斷」選填欄位
若實作成本低於一個小功能：獨立寫入 Assessment
若同步、引用、刪除測試成本過高：Assessment 整體延後到 MVP+1
```

重要限制：

> 如果沒有建立獨立 Assessment store，就不要在現在的 Observation.note 中宣稱已有
> Assessment 功能。

可以先只有 Observation.note，而 UI 將它標為一般備註；真正的判斷 Entity 待後續加入。

### 技術待驗證

以下問題需由 VS Code Copilot 依現有程式碼驗證：

1. Entity reference 是否可用 `targetType + targetId` 表示。
2. `Assessment → Task` 是否只需 Task 的 `projectIds` 加直接開啟，或需要 relation record。
3. Assessment、Observation 是否共同受健康同步 opt-in 控制。
4. 刪除 Observation 或 Task 時，Assessment 引用採保留、標記失效還是 cascade。
5. 多裝置同步時，Assessment 與 evidence references 的衝突語意。
6. 使用者判斷與 AI 判斷的來源欄位最小集合。

在這些尚未驗證前，不應把 Assessment 寫進核准後的最終 schema。

## 建議採用的 MVP Schema 修訂

### Episode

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
```

沒有 `currentScore`；目前顯示值永遠由最近 Observation 推導。

### Observation

```typescript
interface Observation {
  id: string;
  targetType: "episode";
  targetId: string;
  occurredAt: number;
  createdAt: number;
  updatedAt: number;
  kind: "health";
  score?: number;
  trend?: "worse" | "same" | "better" | "resolved";
  note?: string;
  projectIds?: string[];
}
```

Loop 1 建議的重要改動：

- `score` 選填。
- 目前固定解釋為 0–10、越高越嚴重。
- 使用 `occurredAt` 表示觀察或補記的實際時間。
- 保留 `createdAt` 表示資料何時輸入系統。
- `scoreKind`、`relief` 不進入 MVP schema。

若尚未決定是否立即使用 `occurredAt`，至少文件需明確定義現有 `recordedAt`：

```text
recordedAt = 使用者描述的觀察時間，而非系統建立時間
```

補記與跨時區處理都需要這個區分。

## Project／身體部位設計

原始 `ProjectItem.parentId` 保留。`projectIds` 仍是主要多重關聯。

新增一個 UX 決策：

```text
記錄 Health 狀況時，不要求完整操作 Project 樹。
```

可採用：

1. 最近使用的身體部位 chips；
2. 搜尋 Project；
3. 選填的 ProjectTreeSelector；
4. 暫存未分類狀況。

是否把 `area` 作為獨立欄位，需確認以下風險：

- 身體部位可能仍然是 Project 子樹；
- 若另外建立 `area`，會產生 Project tree 與 area tags 雙重分類；
- 若不建立，輸入流程可能太慢。

MVP 建議先使用 `projectIds`，只在快選 UX 證明不足時才新增 `areaIds`。

## 同步與隱私修訂

Loop 1 仍維持健康同步獨立 opt-in，並新增：

1. 健康 Observation、Episode 與未來 Assessment 使用同一個敏感度群組。
2. 關閉健康同步時，Task 與 Scheduled 不應因關聯 Project 而意外攜帶健康內容。
3. 匯出或分享前顯示健康資料範圍提示。
4. 匯出前提醒移除敏感備註或個資。
5. Task 的 Execution Log 是否包含健康內容，應在 UI 上可辨識。

## 修訂後的 MVP 範圍

### 必須做

- 新增 Health Episode 與第一筆 Observation。
- Active Episode 多筆並存。
- 更新、補記、標記已結束。
- 0–10 程度選填。
- 最近常用症狀快選。
- Health Overview。
- Episode Detail 與簡單時間軸。
- Overview 中的 All／Active／Resolved filter。
- 關聯既有 Task、Scheduled、Resource。
- 從關聯 Task 進入既有執行流程。
- 不修改 `runningTask` 語意。
- 本機優先與健康同步獨立 opt-in。
- Episode + 第一筆 Observation 原子寫入。

### 可在 MVP 簡化

- Observation 趨勢先由相鄰分數推導。
- History 不做獨立頁籤。
- 圖表先使用列表或簡單數值時間軸。
- Assessment 先驗證資料成本，再決定是否做最小 UI。

### 明確延後

- Assessment 平台或 ActionSuggestion Entity。
- AI Assessment／醫療診斷。
- Project Health 儀表板。
- Skill Tree。
- 通用 Metric 平台。
- 穿戴裝置與多維度問卷。
- 獨立 Health App。
- 獨立 Avalonia Window。
- 複雜因果關係編輯器。
- 自動化醫療處置。
- Supabase 進階分析 App。

Supabase 可在 Phase 2–3 提供唯讀 View、去識別化匯出或 SQL／Notebook 範本，不另開
NBL 之外的同步來源。

## 建議決策矩陣

| 議題 | Loop 1 建議 | 狀態 |
| --- | --- | --- |
| Health 是否獨立 App | 不做，留在 NBL | 建議採納 |
| Execution Log／Observation | 分離 | 建議採納 |
| 同時 Active Episode | 支援 | 建議採納 |
| 0–10 分數 | 選填，越高越嚴重 | 建議採納 |
| 復發 | 預設建立新 Episode，可重新開啟 | 建議採納 |
| History | 合併進 Overview 篩選 | 建議採納 |
| 常用症狀 | 提供 chips | 建議採納 |
| 開始時間 | 預設現在，可補記 | 建議採納 |
| Project | 選填，不阻塞紀錄 | 建議採納 |
| `projectIds` 相容 | 保留，不強迫 migrate | 建議採納 |
| Assessment | 確立概念，UI／schema 待成本驗證 | 技術待驗證 |
| `areaIds` | 先不用獨立欄位 | UX 待驗證 |
| 看診匯出 | 可做，排在核心紀錄之後 | 後續 |
| Supabase Analytics App | 延後，先做匯出／範本 | 延後 |

## 建議的驗收情境

1. 無需選 Project，也能在 10 秒內建立第一筆頭痛 Observation。
2. 使用者可只寫備註，不輸入 0–10。
3. 30 分鐘後補記一次緩解。
4. 同時新增肚子痛，兩筆 Episode 都可 Active。
5. 從 Episode 開啟既有「休息」Task，並使用既有 runningTask 流程。
6. 完成休息 Task 後，Episode 仍保持 Active。
7. 回到 Episode，新增最後 Observation 並標記已結束。
8. 誤按已結束後，可在 Detail 重新開啟。
9. 隔天查看第一次開始時間、變化與相關處置。
10. 關閉健康同步後，Health 資料不會被一般 Task sync 帶上去。
11. 建立 Episode 時，Episode 與第一筆 Observation 必須同時成功或同時失敗。
12. 若 App 版本不同，缺少新欄位的舊資料仍能正常開啟。

## 需要使用者確認的問題

先只決定以下四項：

1. 是否採用「0–10 選填，越高越嚴重」？     **A: 是**
2. 是否採用「復發預設建立新 Episode，誤操作時重新開啟」？      **A: 是，不過，比方慢性病或者使用者想建立的習慣，這種Episode 應該會非常長，所以，只要他們一變成resolved，那就是造新的 Episode ，對嗎？不過，需要由以前已經resolved 或 active Episode 提供建議文字嗎？比如 active 的就繼續那個 Episode，若為 resolved 才造新的？**
3. MVP 是否只保留 Overview + Episode Detail，History 改為 Overview filter？      **A: 是**
4. Assessment 是否完全留到 MVP+1，還是先做一個完全選填的「我的判斷」？      **A: 留到 MVP+1，因為這有點像是 plugin，應該到時可以開發，只是，我怎麼記得這個還沒開發？**

其他議題可先保留，不阻塞原型。

## 建議的下一步

### 文件流程

1. 將本目錄中的三份 Loop 1 文件加入 Git。
2. 由使用者確認「需要使用者確認的問題」。
3. VS Code Copilot 驗證 Assessment 與 Schema 的實際程式改動。
4. 將通過的決定回寫到 MVP 基準文件。
5. 建立 `loop2` 時再邀請 Gemini 與 Microsoft 365 Copilot 評估新的 UI 草圖。

### Git 流程

兩份 feedback 不是暫存檔，應與 synthesis 一起納入版本控制：

```text
git add Discussion/project/loop1/
git commit -m "docs: synthesize health MVP feedback loop 1"
```

若公司或公開 repository 不適合保留某些 AI 回饋內容，可先將敏感或私人敘述改寫，再 commit。
原始的 `discussion_20261226_health_mvp.md` 已在 Git，因此可從歷史查看 Loop 0；
目前不需要重做 commit，只需保留後續修改的可追溯性。

## Loop 2 建議提示

下一輪不再抽象資料模型，只請評估一個手機線框：

```text
使用者在不舒服的當下，如何在 10 秒內：
- 選最近症狀或輸入名稱
- 選填 0–10
- 選擇「變差／未變／緩解／已結束」
- 儲存
```

要求 Gemini 與 Microsoft 365 Copilot 回覆：

1. 哪一步最可能卡住？
2. 哪個欄位可以預設或省略？
3. 最近常用 chips 是否足夠，或需要語音輸入？
4. 「已結束」與「已緩解」哪個文案更自然？
5. Assessment 是否會讓當下紀錄變慢？
