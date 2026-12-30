# NBL Health MVP Loop 2：Microsoft 365 Copilot 討論回饋與初步收斂

- 日期：2026-12-29
- 目的：供 MAI Code 2 進行第二輪綜整、檢核與規格收斂。
- 參考文件：`discussion_20261226_health_mvp.md`、`discussion_20261228_health_mvp_loop1_synthesis.md`、`gemini_feedback_on_health_mvp_loop_2.md`
- 狀態：**討論回饋／初步建議，非使用者核准的最終規格**。
- 範圍：聚焦疾病／身體不適 Health MVP 的 10 秒記錄動線，兼顧未來一般 Observation、身體健康、Project Health 的語意擴充；不在本輪擴張資料模型。

## 1. 核心觀點

> NBL 不應要求使用者先理解自己的狀況，才能記錄自己的狀況。

Task 回答「打算做什麼」；Execution Log 回答「實際做了什麼」；Observation 回答「觀察到什麼」；未來 Assessment 回答「如何解讀觀察」；Episode 將有時間連續性的相關觀察組織成一段狀況。這些概念應保持分離。

**重要區分：不是所有 Observation 都需要 Episode。** 例如「今天精神很好」可以只是一次觀察，不必建立並結束一個 Episode。但此為未來通用 Observation 的語意方向，**不要求 Health MVP 現在支援獨立 Observation**。

## 2. 語意分類：先辨識使用者意圖，不急著增加輸入模式

| 使用者意圖         | 例子                           | 可能的未來模型                   | 本輪處置           |
| ------------------ | ------------------------------ | -------------------------------- | ------------------ |
| 追蹤身體不適／疾病 | 「開始頭痛，6/10」             | Health Episode + Observation     | **MVP 核心** |
| 記錄身體健康狀態   | 「今天精神很好，睡了七小時」   | 一般 Observation，可關聯 Project | **延後**     |
| 追蹤長期改善目標   | 「想改善睡眠」                 | Project + Task + Observation     | **延後**     |
| 記錄專案健康       | 「NBL 開發順利，但測試有問題」 | Project Observation              | **延後**     |
| 純觀察，尚未分類   | 「下午三點突然疲倦」           | 未分類 Observation               | **延後**     |

不建議在疾病 MVP 的快速表單強制選擇「疾病／身體健康／專案健康／純觀察」四種模式。未來可依入口 Context 預選語意：Health Overview 進入症狀記錄；Active Episode 進入更新；Project 入口進入對應觀察；全域快速記錄可支援純觀察。這些後三者不是本輪交付要求。

## 3. 本輪傾向保留的 MVP 決定

1. `HealthEpisode` 與 `Observation` 獨立 store；新 Episode 與第一筆 Observation **原子寫入**。
2. MVP Observation 使用 `targetType: "episode"`、`targetId`、`kind: "health"`。
3. `score?: number` 選填，範圍 0–10，**越高越嚴重**，只適用目前的症狀嚴重度語意；不將體重、睡眠時數、專案進度硬塞進此欄位。
4. Episode 允許多筆 Active；復發預設建立新 Episode；誤按結束可明確「重新開啟」。
5. Overview（含 All / Active / Resolved filter）與 Episode Detail（Observation 時間軸）為兩個核心 View；History 不另做主頁。
6. Assessment 留到 MVP+1；目前 `Observation.note` 僅為備註，不宣稱已有 Assessment。
7. `projectIds` 選填，不要求先建立 Project；保留既有相容策略。
8. Task／Scheduled 的完成**不自動**結束 Episode；`runningTask`／Execution Log 與 Episode／Observation 分離。
9. 本機優先；健康同步獨立 opt-in；防止透過 Task、Scheduled 備註／URL／關聯欄位間接洩漏健康內容。
10. Deep-link 先實作已知參數的白名單處理；未知 `action`／`sheet` 安全退回 Health Overview。

以上為討論收斂方向，仍待 MAI Code 2 對照主規格與現有程式碼確認。

## 4. 10 秒快速輸入：建議驗證的兩個情境

### 情境 A：突然頭痛

1. 進入 Health Overview，看到「現在怎麼樣？」與最近常用症狀 chips（頭痛／肚子痛／眼睛乾）。
2. 點選「頭痛」，若不存在適合更新的 Active Episode，進入新增流程。
3. 可選填 0–10 嚴重度與備註；時間預設現在；Project 不阻塞。
4. 儲存後同時建立 Episode 與第一筆 Observation。

**防誤串：** 若存在同名 Active Episode，應提供明確的「更新既有」選項，不默默串入；若有多個同名 Active Episode，需讓使用者選擇目標。Resolved 歷史可提供名稱建議，但不能默默重新開啟。

### 情境 B：半小時後頭痛好轉

1. Overview 顯示 Active 頭痛與最近一次程度，點「更新」。
2. 快選「變差／差不多／好轉／已結束」，分數仍選填。
3. 「好轉」新增 Observation，Episode 保持 Active；「已結束」新增 Observation 並轉為 Resolved。
4. **分數 0 不自動代表 Episode 已結束**；狀態轉換必須是明確操作。

**中文文案建議：** 以「好轉」描述變化，以「已結束」描述病程結束；避免把「已緩解」同時用於兩者。這是待 UI 實測的建議，不是已定案文案。

## 5. Loop 2 必須測試的邊界

### A. 補記與時間排序

- `occurredAt`：使用者所描述的實際觀察時間；`createdAt`：資料寫入時間。
- 例如 21:00 輸入下午 15:00 的頭痛，時間軸應按 15:00 排列。
- 「最後寫入」不一定是「最後發生」；目前顯示程度應由 `occurredAt` 最新的有效 Observation 推導，並制定同時間戳時的穩定排序規則。
- 補記不得無意改變 Episode 的已結束狀態。

### B. 已結束、復發與重新開啟

- 復發預設新 Episode；重新開啟只用於誤操作的明確修正。
- 建議保留可追溯的狀態更動歷史，避免重新開啟時無痕抹掉先前的結束操作；**實作方式待技術評估**，不要為此在 MVP 強加完整 event sourcing。

### C. 關聯與隱私

- 同 Project 的 Task／Scheduled 可能透過名稱、備註、URL 透露健康資訊，即使 Episode store 本身不同步。
- Phase 0 應測試同步 allowlist 與關聯欄位的實際資料流，不只檢查 store 開關。

### D. 同名與多 Active

- 同時存在多個 Active Episode 時，不依名稱自動合併。
- 常用 chips 只宜自動帶入症狀名稱與「現在」；Project／部位最多作可取消建議，避免沿用錯誤分類。

## 6. 不要讓現在的疾病模型鎖死未來

目前 schema 可維持：

```typescript
interface Observation {
  id: string;
  targetType: "episode";
  targetId: string;
  coccurredAt: number;
  createdAt: number;
  updatedAt: number;
  kind: "health";
  score?: number; // 0–10，症狀越嚴重越高；MVP 限定語意
  trend?: "worse" | "same" | "better" | "resolved";
  note?: string;
  projectIds?: string[];
}
```

未來一般 Observation 可能需要體重（kg）、睡眠（小時）、運動次數、專案進度等不同量測語意；**本輪不設計通用 Metric 平台，也不更改已收斂的 MVP schema**。保留概念與擴充方向即可。

## 7. 給 MAI Code 2 的第二輪工作清單

請依序：

1. **比對** Loop 0、Loop 1 synthesis、Gemini Loop 2 與本文件，標示「已由使用者確認／跨 AI 建議一致／仍待決／明確延後」，不要把 AI 意見直接當成使用者核准。
2. **凍結疾病 MVP 範圍**，只處理 10 秒輸入、補記時間、chips、中文文案、同名 Active 的防誤串，以及必要的隱私與 Deep-link 邊界。
3. **提供手機 wireframe**：新增頭痛、更新頭痛各一個，計算實際點擊／輸入步驟，避免先做複雜分類入口。
4. **請 VS Code Copilot 對照現有 repo 驗證** Dexie migration、原子寫入、`projectIds` lazy migration、同步 allowlist、Deep-link fallback 與時間排序。此文件不宣稱已完成程式碼檢查。
5. **整理測試案例**：新建、更新、補記、同名 Active、resolved 後復發、誤按重新開啟、Task 完成不結束 Episode、健康同步關閉時的間接洩漏。
6. **另列未來方向**：一般 Observation、身體健康、Project Health、Assessment plugin、AI 透過 App schema／語意操作 UI。不要把它們加入 Phase 1 交付。

## 8. 待討論，不預先替使用者決定

- 「好轉／已結束」是否為最自然的繁體中文 UI 文案？ **A: `結案`會否太正式？您有更好的嗎？
- 多個同名 Active Episode 的選擇介面是否會破壞 10 秒流程？ **A: 會讓多個同名，這感覺上是使用者的責任，他應該自己保持少量的同名，會想同名，應該就是他覺得很有必要吧？**
- 重新開啟的狀態歷史要如何以最小成本保留？ **A:可能就是紀錄重啟的動作，到時回推就能抓到，如何？需要將前一個Resolved 觀察註記有另一個觀察產生？我沒完全搞懂。**
- `occurredAt` 相同或補記晚於結束時間時，應採何種一致的排序／狀態規則？ **A:原則是：阻止資料矛盾，而不是阻止合理的歷史補記。也許可以在創造或修改 Observation 時提醒甚至限制使用者輸入邏輯衝突的觀察。**
- 全域入口是否仍預設疾病記錄，或只讓 Health 入口預設疾病？此項與未來通用 Observation 的入口設計有關，MVP 不必全面解決。 **A: 我覺得若以 Tab 來看的話，預設進入 Project Health View 時，預設的Tab 就停在`不舒服`如何？雖然可以鼓勵使用者加入`舒服`的行列，但通常人們10秒內要填的應該是很不舒服吧？然後，有 Overview, Detail 的 Tabs，然後給個 `+` 使用者可以自己抓想要的 Project 變成一個 Tab (當然，也可以在該 Tab 給個 `-` 把它由 Tabs 中取下)，這樣呢？**

## 9. 一句話結論

> **Loop 2 先把「不舒服時能在 10 秒內留下正確且不誤串的觀察」做好；讓疾病 Episode MVP 足夠簡單，同時在語意上保留未來獨立 Observation、健康目標、Project Health 與個人 AI 操作 NBL 的路。**

---

*本文件為 Microsoft 365 Copilot 對話回饋整理，供 MAI Code 2 第二輪討論；非正式規格或現有程式碼驗證結果。*

---

## 附錄：Health MVP Loop 2 後續討論補充（NBL）

- 日期：2026-12-29
- 用途：**直接接在** `ms365_feedback_on_health_mvp_loop2.md` 文末，交由 MAI Code 2 綜整。
- 性質：使用者對前份文件五個待議題的回覆，以及 Microsoft 365 Copilot 的補充建議。
- **注意：使用者的構想、AI 的建議、待驗證事項應分開看待；本附錄不是凍結後的規格。**
- 範圍：只談 NBL；不把 ActionManifold 的發想納入本次 Health MVP。

## 1. Episode 結束用語：「收案」還是「結案」？

**使用者提出：** 考慮將「好轉／已結束」中的結束操作稱為「收案」，並詢問英文。

**Copilot 建議：**「收案」在部分醫療／社福脈絡也可指開始接案，容易有歧義；較建議用「結案」（操作，英文可寫 **Close Case** 或較短的 **Close**），並保留資料狀態 `active` / `resolved`。重新開啟可用 **Reopen**。另「好轉」（**Improving**）仍只表示程度改善，不代表結案。

**待決：** UI 究竟用「結案」還是較口語的「已結束」？建議實際放進手機按鈕與時間軸比較，勿直接把「收案」視為定案。

## 2. 多筆同名 Active Episode

**使用者立場：** 允許同名；使用者自行控制同名數量。若刻意建立多筆同名，可能有其必要，不應強制唯一。

**Copilot 補充：** 同名可以，但系統不能依名稱自行猜測更新對象。從 Episode Detail 點「更新」時，目標已明確，無須再選；從症狀快選 chip 進入且找到多筆同名 Active 時，應顯示簡短清單（開始時間等辨識資訊）並提供「新增一次」選項。

**待驗證：** 選擇介面是否影響 10 秒流程；不應為了極少數多同名情況拖慢一般使用者。

## 3. 重新開啟：保留同一 Episode 與操作痕跡

**使用者提議：** 在原本結案處加一筆「何時被重新開啟」的註記，然後讓同一 Episode 回到 Active。

**Copilot 認同並補充：** 可用時間軸呈現，例如：

- 09:00 開始頭痛
- 12:00 好轉
- 15:00 結案
- 15:05 重新開啟（修正誤操作）
- 18:00 再次結案

Episode 身分不變，`status` 反映**目前**狀態；歷史上的結案 Observation／操作紀錄不能被誤解成目前仍為 Resolved。**最小保留方式待 MAI Code 2 評估**：可以考慮輕量狀態事件或註記，但不要在本輪預設必須新增完整 Event Sourcing。

## 4. `occurredAt` 例外：輸入端驗證，但不禁止合理補記

**使用者提議：** 在填寫 Observation 時擋掉不合理的時間例外。

**Copilot 建議分兩種：**

1. **相同 `occurredAt`：** 不一定是錯誤，可能為補充觀察；建議允許，顯示時以 `occurredAt`、`createdAt`、`id` 作穩定排序（確切規則由實作確認）。
2. **結案後補記：** 若 15:00 結案、21:00 補記 12:00 的觀察，應允許；若填入 18:00 的新觀察，應提示時間已超出本次 Episode 的結束範圍，讓使用者選擇修正結束時間、重新開啟或建立新 Episode，**不自動改變狀態**。

**待決：** 這些檢查應在哪一層實施（UI、資料服務或兩者）；結案時間是否允許編輯及其歷史如何保存。原則是**防止矛盾，而不是禁止歷史補記**。

## 5. Project Health View：預設「不舒服」＋使用者自訂 Project Tabs

**使用者新構想：**

- 進入 Project Health View 時，預設 Tab 停在「**不舒服**」，優先服務急需快速記錄症狀的使用者。
- 也可以鼓勵記錄「舒服」的狀態，但不阻礙最常見的急迫輸入。
- 使用者可按 `+` 選擇自己想關注的 Project，加入成為 Tab；可按 `-` 從 Tabs 移除。
- 使用者同時提及 Overview / Detail Tabs 的構想。

**Copilot 建議的導航層次：**

- **第一層：關注範圍**，例如「不舒服」「睡眠」「運動」「NBL 開發」「+」。
- **第二層：內容導航**，例如在「不舒服」中先顯示 Overview，點某筆 Episode 進入 Detail，再返回 Overview。Overview / Detail 不與 Project Tabs 混在同一層。
- `-` 只代表**取消釘選／從導覽移除**，不得刪除 Project、Episode 或 Observation。
- 自訂 Project Tab 未來可呈現相關 Task、Scheduled、Resource 與 Project Observation，但**不代表疾病 MVP 現在就要實作通用 Project Health**。

**待驗證／分期：**

- MVP 是否先只實作「不舒服」入口及 Overview → Detail？
- 自訂 Tabs 先列為後續 UI 擴充，還是只做最小釘選機制？
- 「Project Health View」名稱是否容易讓人誤認所有 Project 都是身體健康？命名可再討論。
- Tab 數量過多、窄螢幕與無障礙操作需要在 wireframe 評估。

## 6. 對 MAI Code 2 的整合請求

請將本附錄與前份 Loop 2 回饋**一起閱讀**，不要將它覆蓋前文，也不要把探索中的 Project Tabs 視為已核准的 Phase 1 功能。

建議輸出三欄決策表：

1. **使用者已表達的偏好**：允許同名 Active；同一 Episode 重新開啟並留痕；傾向在輸入端防止時間矛盾；預設「不舒服」及可自訂 Project Tabs 的構想；提出「收案」一詞。
2. **Copilot 的建議**：考慮「結案／Close Case」；同名不自動串接；合理補記可接受；Overview / Detail 作第二層導航；取消 Tab 不刪資料。
3. **仍待實作驗證或使用者定案**：最終中文文案、狀態歷史最小實作、時間驗證規則、自訂 Tabs 的 MVP 範圍與 UI。

**本輪主軸不變：先完成不舒服時 10 秒內可用、資料不誤串的 Health Episode 記錄，再逐步擴充其他 Project 與 Observation。**
