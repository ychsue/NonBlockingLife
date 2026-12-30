# Health MVP Loop 2 收斂回饋（Gemini）

* **對應基準**：`discussion_20261228_health_mvp_loop1_synthesis.md`
* **評論角色**：產品概念、UX 邊界、低摩擦輸入、Deep-link 擴充與實作收斂檢核
* **日期**：2026-12-29
* **定位**：本輪不再新增資料模型戰場，目標是確認 Loop 1 待決事項、鎖定 URL Deep-link 邊界，並協助 MAI Code 2 凍結 MVP 規格與保留 Phase 2–3 路線圖。

---

## 一、Loop 1 四題使用者決策的收斂建議

針對綜整文件中「需要使用者確認的問題」之回覆，建議正式納入下一版 MVP 規格：

1. **0–10 分數選填、固定「越高越嚴重」**：**確認採納**。移除 `scoreKind` 與 `relief` 切換，降低生病腦霧時的認知負擔。
2. **復發預設建立新 Episode，誤操作時「重新開啟」**：**確認採納**。
   * **針對慢性病／長期習慣**：規則維持一致（一旦 `resolved`，再次發生即建立新 Episode）；慢性病或長期追蹤項目平時不需頻繁按 `resolved`，而是維持 `active` 並持續累積 Observation。
   * **建議文字分層策略（避免誤串病程）**：
     * 歷史 `active` 與 `resolved` 皆可提供**症狀名稱與 chips 快選建議**。
     * **僅對 `active` Episode 提供「更新既有」入口**；對 `resolved` 則只作為「新增 Episode」的文字參考，不默默接回舊病程。
3. **只保留 Overview + Episode Detail，History 改為 Overview filter**：**確認採納**。
4. **Assessment 留到 MVP+1（Plugin 概念）**：**確認採納**。
   * Loop 0 基準原本就沒有 Assessment entity 或 plugin 架構，因此保留在未來階段是正確的。
   * MVP 階段只使用 `Observation.note` 作為一般備註，UI **不宣稱**已有 Assessment 功能。

---

## 二、入口與 Deep-link 策略（取代「三選一模式」）

針對「從 `runningTask` 跳轉（主動）」與「身體突然不舒服（被動）」兩種情境，**不建議在 MVP 表單內做成「不想要的(病症) / 想要的 / 純紀錄」三種模式**（會拖慢 10 秒快速輸入）。

改採 **「URL 參數預帶 Context ＋ 白名單安全降級」**：

* **預設入口（全域／Dashboard）**：維持預設進「狀況記錄（病症）」，直接顯示 Active 狀況與常用 chips。
* **Deep-link 參數預留（例如 `?projectId=...&action=...&sheet=...`）**：
  * 讓 `runningTask` 的連結 URL 可指向 `project health` View，未來能依參數決定要帶入哪個 Project 或開啟哪種表單／Sheet。
  * **MVP 安全降級規則**：先只處理已知的 `projectId` / `action` 白名單；遇到尚未實作或未知的 `sheet`／`action` 時，一律安全 fallback 到預設的 `Health Overview`，避免舊連結或外部連結卡死畫面。
  * **邊界守則**：即使未來從「吃藥／休息」Task 的 URL 跳轉進來填寫，完成該 Task 仍**不會自動**將對應的頭痛 Episode 標記為 `resolved`。

---

## 三、進入實作前必須防範的 4 個邊界風險

1. **「最近常用 chips」的自動帶入限制**
   * 建議先只自動帶入**症狀名稱與預設時間（現在）**。
   * Project／身體部位僅作為「可一鍵取消的建議 chip」，避免使用者在不同情境誤沿用錯誤分類。
2. **補記時間（`occurredAt`）與建立時間（`createdAt`）需清晰區分**
   * 若目標包含提供醫師或未來個人 AI 參考，事後補記時畫面與匯出都必須明確顯示 **`occurredAt`（實際觀察時間）**，避免誤判發作時間軸。
3. **關閉健康同步時的「間接洩漏」檢查**
   * 在實作 Phase 0 同步 allowlist 時，需確認關聯了同一個 `projectIds` 的 Task／Scheduled，不會因為備註或連結欄位而把健康內容意外帶進一般 Task 同步路徑。
4. **Loop 2 焦點對齊**
   * 既然 Assessment 已確定延後到 MVP+1，Loop 2 不再評估 Assessment 是否影響速度；焦點應完全收斂在 **10 秒輸入動線、補記時間、chips 與中文文案（「已結束」vs「已緩解」）**。

---

## 四、給 MAI Code 2 的收斂清單（MVP Frozen）

### Frozen（進入 Phase 0 驗證與 Phase 1 實作）

* `HealthEpisode` + `Observation` 獨立 store，建立時原子寫入第一筆 Observation。
* `Observation` 欄位精簡：`targetType: "episode"`、`targetId`、`occurredAt`、`createdAt`、`updatedAt`、`kind: "health"`、`score?`（0–10 越高越嚴重）、`trend?`、`note?`、`projectIds?`。
* 無 `currentScore`（一律由最新 Observation 推導）。
* 雙核心畫面：`Health Overview`（含 All / Active / Resolved 篩選）與 `Episode Detail`（時間軸顯示開始時間、變化、關聯處置 Task／Scheduled）。
* 復發＝建立新 Episode；`active` 才引導更新；`resolved` 僅提供文字建議與誤操作「重新開啟」。
* Deep-link URL 參數採用「白名單＋安全降級至 Overview」。
* 本機優先、健康同步獨立 opt-in。

---

## 五、明確延後至 Phase 2–3 的擴充清單（Out of Scope for MVP）

此區清單用於讓 Phase 1 專心收斂，並在 Phase 1 完成後作為後續開發對照：

1. **Project Health 專屬建立與呈現規則**
   * 健身（胸肌／核心訓練）、體重控制、長期習慣等偏向 **Project + Task + Execution Log** 的流程。
   * 由 `runningTask` URL 透過 `?projectId=...&action=...&sheet=...` 呼叫對應的專案健康表單或專屬 Sheet。
   * 避免將體重、組數、次數等非嚴重度數值硬塞進病況用的 `0–10 score` 欄位。
2. **`Assessment` Entity / Plugin 架構與個人 AI 診斷輔助**
   * 讓使用者或個人 AI 對既有的 `Observation` 產生獨立的解讀／判斷。
   * 紅線：AI 產出不得覆寫原始 `Observation`，且必須標示來源與「非醫療診斷」。
3. **看診／AI 分析友善匯出與 Supabase 進階分析範本**
   * 依時間區間與分類（病況 vs 訓練）分層匯出 Markdown / CSV / JSON 摘要，匯出前提示移除個資或敏感備註。
   * 針對使用者自建 Supabase，提供唯讀 SQL View 或分析 Notebook 範本（不另開獨立 Health App）。
4. **其他明確延後項目**
   * `areaIds` 獨立欄位（先以 `projectIds` + 常用 chips 驗證是否足夠）。
   * 通用 Metric 平台、穿戴裝置整合、多維度問卷。
   * 獨立 Avalonia 桌面 Window 與複雜圖表。

---

## 六、建議下一步

1. 將本文件與 M365 Copilot 的 Loop 2 意見交由 **MAI Code 2** 回寫更新主規格（取代 Loop 0 成為 `MVP v1`）。
2. 請 **VS Code Copilot** 依現有程式碼驗證 Phase 0（Dexie version migration、`projectIds` lazy migration、同步 allowlist、Deep-link 降級與原子寫入）。
3. 若 UI 草圖確認 10 秒輸入動線順暢，即可直接啟動 Phase 1 開發，不需再開啟新一輪資料模型討論。
