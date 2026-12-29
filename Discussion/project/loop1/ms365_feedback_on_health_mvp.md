# NBL Health MVP：Observation → Assessment → Action 設計回饋

**日期：2026-12-28**  
**用途：提供 MAI Code 2 統整與技術驗證；不是最終實作規格。**  
**參考：** `discussion_20261226_health_mvp.md`、`gemini_feedback_on_health_mvp.md`，以及 Young-Chung 與 Microsoft 365 Copilot 的後續討論。

## 1. 核心方向

NonBlockingLife 不只協助使用者在活動轉換時選擇下一個 Task，也應讓使用者理解當前身心狀態，進而做出有意識的選擇。Health 是第一個「狀態導向 View」，未來相同概念可能延伸到 Project Health 與 Skill Tree，但**不代表現在要建構通用健康評分引擎**。

核心概念：

- **Observation（觀察）**：在特定時間觀察到的事實、感受、量測或衍生數值。
- **Assessment（評估）**：使用者、系統或 AI 根據證據形成的解讀、假設或判斷；應可追溯，也可互相矛盾。
- **Action（行動）**：沿用既有 Task／Scheduled／Selection Cache／Execution Log；Assessment 不直接改動 `runningTask`。
- **Episode（持續狀況）**：把一段期間內的相關 Health Observations 組織起來，可同時存在多個 active Episode。

典型循環：**Observe →（可選 Assess）→（可選 Choose / Act）→ Observe**。不強迫每次輸入走完所有步驟。

## 2. 已形成的設計共識

1. Health 有獨立 View，但仍屬 NBL，同享既有 Task、Scheduled、Resource、Project 關聯。
2. Episode／Observation 與 Task Execution Log／Selection Cache 語意分離。完成「休息」Task 不等於頭痛結束。
3. Assessment 應是**獨立 Entity**，不是 Observation 的備註欄；建立它完全選填。
4. 使用者在新增或更新 Observation 後，可以：直接儲存；加 Assessment；關聯／建立 Task；立即執行或留待稍後。也允許直接從 Observation 連到 Task，不必先建立 Assessment。
5. **Pending／待辦是 Task 端的生命週期語意，不是 Assessment 狀態。** Assessment 說明判斷或行動理由，Task 管理執行。
6. Assessment 不自動控制 Task。啟動、中斷、完成仍遵守既有流程與使用者選擇。
7. 保留歷史，不以最新評估覆寫舊評估；AI 推論需標明來源、依據與不確定性。
8. Health 本機優先，健康同步獨立 opt-in；不做 AI 診斷或自動醫療處置。

## 3. 使用者流程：避免讓 NBL 變得 Blocking

### 情境 A：只記錄

「頭痛 6/10」→ 儲存 Episode + 首筆 Observation，結束操作。

### 情境 B：記錄加判斷

「頭痛 6/10」→ 選填 Assessment「可能與昨晚睡眠不足有關」→ 儲存；判斷不應被呈現為確定因果。

### 情境 C：立即行動

記錄頭痛 → 從現有 Task 選擇「休息」→ 經既有執行入口啟動。Assessment 可略過。

### 情境 D：稍後處理

記錄頭痛 → 選填 Assessment → 關聯或建立「安排就醫」Task → 留在現有待辦池，**不切換** `runningTask`。

### 情境 E：回顧

Episode Detail 顯示時間序列、相關 Assessment、關聯 Task 與實際 Execution Log。使用者可以看見「觀察、當時怎麼想、選了什麼、後來怎樣」，但 UI 不應把時間相關性直接宣稱為因果。

## 4. 建議的概念資料模型（供技術驗證，非定案 Schema）

```typescript
type EntityRef = {
  type: "episode" | "observation" | "task" | "taskRun" | "project" | "resource";
  id: string;
};

type Assessment = {
  id: string;
  target: EntityRef; // 評估的主體，例如某次 Episode 或 Project
  summary: string;
  source: "user" | "system" | "ai";
  evidenceRefs?: EntityRef[]; // 可指向多個 Observation，也可預留其他證據
  createdAt: number;
  updatedAt: number;
  // AI 來源、模型版本、推論時間及信心表述：後續再決定最小欄位
};
```

**注意：** 上述 `EntityRef` 僅是語意草案。實際應評估與現有 `projectIds`、`targetType + targetId`、同步 allowlist、索引和 ID 規則的一致性。`evidenceRefs` 的快照／引用失效處理尚待設計。

### Observation 的量測語意

原 Health `scoreKind: severity | relief` 不適合擴展為所有領域的通用 score。健康症狀可採選填 0–10、越高越嚴重；專案進度則可能是百分比。建議長期考慮 `metric/value/unit` 或依 kind 的 discriminated union，但**不要為 MVP 先做通用 Metric 平台**。衍生數值可作 Observation，解讀／風險判斷屬 Assessment。

### 時間語意

區分「描述的發生／觀察時間」與「系統建立時間」，允許補記及修正 Episode 起始時間。若 `recordedAt` 沿用原文件，需清楚定義其意義。

## 5. MVP 範圍與延後項目

### 本輪優先

- Health Episode 建立、更新、結束、歷史查看；同時多個 active。
- Health Observation 時間序列；分數選填、簡單趨勢與備註。
- Health Overview 與 Episode Detail；History 可先合併成篩選列表。
- 能關聯既有 Task／Scheduled／Resource；不改動 Task 執行語意。
- 支援事後補記；不要求先建立 Project 樹才能記錄。
- 獨立健康資料同步 opt-in、匯出範圍提示及失敗回報。

### Assessment 的 MVP 決策待 MAI Code 2 評估

**建議最小路徑：** 先確立 Assessment 獨立 Entity 與引用語意；若實作成本可控，可提供一個完全選填的「我的判斷」輸入與關聯 Task 功能。若成本偏高，先完成 Episode／Observation 與 Task 關聯，Assessment 留待下一小版，**但不可把 Assessment 暫時塞入 Observation.note 後再視為等價模型**。

### 延後

- 獨立 Health App／Avalonia Window。
- AI 自動 Assessment、AI 診斷、複雜建議引擎。
- ActionSuggestion 獨立 Entity，除非現有 Task 流程明確無法表達。
- Project Health 儀表板、通用 Metric／Assessment 規則引擎、Skill Tree。
- 穿戴裝置、多維問卷、複雜圖表、因果編輯器。

## 6. 需 MAI Code 2 驗證的問題

1. **Assessment → Task 關聯**：使用單向 `relatedTaskIds`、通用關聯表，或由 Task 記錄 `assessmentId`？如何避免雙向同步失配？「建議的 Task」與「實際執行的 Task」如何區分？
2. **待辦語意**：現有 Task Pool／Micro Task／Scheduled 哪種最適合「稍後處理」？不要臆造新的 `pending` 狀態。
3. **Interrupt 整合**：如何從 Observation／Assessment 找到既有 Task 並沿用目前選擇與啟動流程？不直接修改 `runningTask`。
4. **Schema／同步**：Dexie 新 store、索引、transaction、資料版本、主鍵判斷、allowlist、健康資料 opt-in 如何落地？Assessment 若引用健康 Observation，是否必須視為敏感資料一併隔離？
5. **資料一致性**：建立 Episode + 首筆 Observation 的原子性；Assessment 引用刪除後的 Observation／Task 如何處理？
6. **Project 與身體部位**：`projectIds` 保留多重關聯，但身體部位是否應是獨立屬性／建議標籤，而非強迫使用者建立 Project？
7. **來源可信度**：AI-derived Observation 與 AI Assessment 如何標示、保留依據、避免重複寫入與誤導？
8. **MVP 取捨**：Assessment 是首版實作還是只預留？請估計具體變更面、測試案例與相容性風險，並至少指出一項可刪除／延後項目。

## 7. 驗收情境

- 新增頭痛並在 10 秒左右完成最小紀錄（設計目標，非保證）。
- 30 分鐘後補記緩解；同時新增另一個 active 症狀。
- 選填 Assessment，保留來源與所依據的 Observation。
- 從 Assessment 選既有休息 Task：可以現在執行，也可以稍後處理；兩者都不自動結束 Episode。
- 關閉 Episode，隔天查看完整歷史；必要時為新發作建立新 Episode。
- 關閉健康同步時，健康 Episode／Observation／Assessment 不會經由一般 Task 關聯意外上傳。

## 8. 本輪結論與交接要求

**建議方向：** 以 Health Episode／Observation 做可用的第一版；將 Assessment 確立為獨立、選填、可追溯的判斷 Entity；Action 重用 NBL 既有 Task 系統，保留使用者選擇權。不要因未來 Project Health／Skill Tree 的彈性，提前建造龐大的通用狀態引擎。

請 MAI Code 2 將本文件與原討論、Gemini 回饋對照，輸出：**採納／調整／延後、具體 schema 差異、與既有程式碼相容性、最小實作順序、測試清單，以及仍需使用者決定的事項**。本文件是協作意見，不應直接視為已核准的最終規格。
