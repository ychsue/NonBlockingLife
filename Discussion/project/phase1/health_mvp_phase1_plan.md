# Health MVP Phase 1 簡要規劃

## 文件狀態

- 日期：2026-12-30
- 依據：Loop 2 結論與已完成的 Phase 0
- 性質：進入實作前的 Phase 1 範圍收斂

## Delete 決策

Phase 1 原則上不提供 Delete。

原因：

1. `Resolved` 是狀況已經結束，不是刪除病程歷史。
2. 正常使用路徑不應把「不舒服已結束」變成資料刪除。
3. 立即加入 Delete 會先引入連帶刪除、重新同步、誤刪復原與隱私清理規則。
4. 在儲存前可以直接取消新增；Phase 1 因此先避免建立「反悔後只能亂刪」的操作。

但 Phase 1 仍要保留最小修正能力：

- Episode 名稱輸入錯誤：允許編輯名稱。
- 誤按已結束：允許 `重新開啟`，並保留 transition history。
- Observation 記錯時間、程度或備註：允許編輯；原資料模型不要求 Phase 1
  提供完整欄位變更歷史。

若誤建一筆完全無意義的 Episode，先不要透過 `Resolved` 假裝刪除。真正的 Delete
與 cascade／確認文案列入 Phase 1 完成後的追蹤項目，由使用者需求決定是否實作。

## Detail 顯示決策

Detail 的資料狀態與操作不因螢幕大小改變；只改呈現容器。

### 手機

使用完整 Detail 頁面：

```text
Overview
→ 點 card／更新
→ Detail
← 返回 Overview
```

原因是 Detail 包含時間軸、補記、狀態轉換與關聯內容，不適合擠進狹窄 drawer。

### 平板／桌面

可視空間足夠時採 side panel 或 master-detail 分欄：

```text
Overview list | Episode Detail
```

仍保留相同的 Detail 狀態、返回邏輯與 deep-link 契約。不要讓桌面 Detail 成為另一套
功能分支。

### 判斷原則

- 窄螢幕：完整頁面。
- 寬螢幕：分欄或可關閉 side panel。
- 暫存表單、簡短確認：可以使用 dialog 或 bottom sheet。
- Episode Detail 長時間軸：避免使用窄 drawer 或 transient bottom sheet。

Deep-link 仍採：

```text
?sheet=health&action=navigate
?sheet=health&action=navigate&view=detail&episodeId=<id>
```

`view=detail` 在手機開完整頁面，在桌面開 master-detail 中的對應 Detail。

## 嚴重程度與 Project 語意

- 不舒服情境固定顯示「嚴重程度」，0–10 代表越高越嚴重。
- Health 表單使用 `ProjectTreeSelector`，支援多選與既有 Project CRUD。
- `HealthEpisode.projectIds` 是該 Episode 的預設／主要關聯。
- 新增或更新 Episode 時，新 Observation 預設繼承全部 Episode `projectIds`，
  但使用者可在該 Observation 改為不同集合。
- Observation 的 `projectIds` 是該筆觀察當下的內容，不會被 Episode 後續變更覆寫。
- 修改 Episode `projectIds` 只影響後續新增 Observation。
- Episode／Observation 仍為 local-only。Project 名稱與樹狀結構沿用既有同步機制，
  因此 UI 在 Project selector 明示敏感資訊提示。

## Phase 1 實作順序

1. Overview 載入 Active／Resolved Episodes。
2. 建立症狀 quick form。
3. 同名 Active 的選擇與「新增一次」。
4. Episode Detail 與 Observation 時間軸。
5. 更新狀況、已結束、重新開啟。
6. 允許修正 Episode 名稱與 Observation 基本欄位。
7. responsive Detail 容器。
8. 錯誤時間／狀態的修正選項。
9. 手機 wireframe 的 10 秒走查。

## 暫不納入

- Episode／Observation Delete UI。
- Project Tabs。
- Assessment。
- Health cloud sync。
- 一般 Observation。
- Project Health。
