# 想修改 Tab 導航的邏輯

## [2026-12-31] ychsue 因為 [TabNavigation.tsx](pwa\src\components\TabNavigation.tsx) 現在已經塞太多東西了，這樣，光找 tab 可能就很煩，有沒有甚麼好的想法呢？依功能分 Window？依使用者想要的釘選？

### MS365 Copilot 
我覺得您這次碰到的問題，其實是 NBL 發展到一定程度後，很自然會遇到的 資訊架構（Information Architecture）問題。😄

而且我傾向於：依功能分組 + 使用者自訂釘選，兩者並不衝突。

不過，我不建議現在就把功能拆成不同 Window。

1. 先看看目前的問題

我讀了您提供的 TabNavigation.tsx，目前共有 10 個 Tab：

Inbox
Candidates
Task Pool
Scheduled
Micro Tasks
Log
Resources
Macros
Guide
不舒服（Health）

其中 Macros 是實驗功能，Health 則是這次新增的功能。

目前的實作是水平捲動的 Tab Bar。

這樣有兩個問題：

可發現性（Discoverability）：使用者不知道右邊還有多少功能。
認知負擔（Cognitive Load）：使用者必須記得功能在哪裡。

更重要的是，未來 Health 可能還會增加其他功能，Tab 數量只會繼續成長。

2. 我比較推薦的設計

我會把 NBL 的導覽分成兩個層次。

第一層：使用者常用的功能

頂端保留少量 Tab，例如：

📭 Inbox　🎯 Candidates　📅 Scheduled　🩺 Health　☰ More

這裡的重點是：

前面四個 Tab 由使用者決定，More 則固定存在。

也就是說，使用者可以：

釘選常用功能
取消釘選
調整順序

但即使沒有釘選，功能也不會消失。

第二層：依功能分類的完整選單

點選 More 後，出現：

日常活動

Inbox
Candidates
Task Pool
Scheduled
Micro Tasks

紀錄與資源

Log
Resources

健康

Health

工具與說明

Macros
Guide

這樣即使未來增加到 20 個功能，頂端也不需要跟著增加。

3. 那麼，Window 呢？

我反而認為 Window 應該是另一個概念。

Tab 是「我要去哪裡」，Window 是「我要同時看什麼」。

例如：

使用者正在 Scheduled 安排活動，卻想同時參考 Health 的紀錄。

在桌面環境中，如果可以把 Health 開成另一個 Window，確實很方便。

但在手機上，這個設計可能沒有太大的意義。

所以我建議：

功能	建議用途
Tab	快速切換常用頁面
More	尋找所有功能
Pin	個人化快速入口
Window	桌面環境的進階多視窗功能

其中 Window 可以留到以後再實作。

4. 我認為有個細節特別重要

目前開啟的頁面，即使沒有被釘選，也應該讓使用者知道自己在哪裡。

例如使用者從 More 進入 Resources。

此時可以讓最後一個位置顯示：

📭 Inbox　🎯 Candidates　📅 Scheduled　📚 Resources ▼

其中 Resources 是暫時顯示的目前頁面。

使用者可以直接將它釘選。

這樣就不會發生：

「我明明正在 Resources，為什麼上面的 Tab 沒有任何一個被選取？」

這個小細節會影響整體操作的直覺性。

5. 對目前程式的建議

從 TabNavigation.tsx 來看，您目前使用：

TABS 定義頁面
currentSheet 判斷目前頁面
setCurrentSheet() 切換頁面
data-tour 與 nextStep() 配合 Product Tour。

我建議先不要改變現有的頁面切換機制。

只改導覽層即可。

第一步可以先將 TABS 擴充成：

type TabDefinition = {
  sheet: AllPages;
  label: string;
  icon: string;
  category: "activity" | "records" | "health" | "tools";
  defaultPinned?: boolean;
};


接著：

從 TABS 產生完整功能選單。
從使用者設定產生釘選 Tab。
保留既有的 handleTabSelect()。
確保 Product Tour 仍能找到對應入口。

如此一來，對原有功能的影響比較小。

6. 但我還有一個不同角度的想法

其實 NBL 與一般 Task Manager 有點不同。

NBL 的核心不是管理一大堆功能，而是幫助使用者在生活活動之間做出有意識的選擇。

因此，我甚至認為：

NBL 的導覽應該逐漸從「功能導向」轉成「使用情境導向」。

例如：

我現在要做什麼？
我要規劃接下來的活動。
我要回顧過去。
我現在身體不舒服。
我要管理自己的資源。

這些情境可能比 Inbox、Task Pool、Log 等技術性的功能名稱更容易理解。

但這是比較長期的方向，不需要現在就重構。

我的結論

如果是我，這個階段會選擇：

✅ 固定的 More 選單 + 使用者可釘選的 Tab + 功能分類

❌ 暫時不引入多 Window。

而且我會先做一個最小版本，保留目前所有頁面的切換方式。

不過，我想跟您討論一個更根本的問題：

您希望 NBL 的 Tab 比較像：

A. 瀏覽器的分頁：使用者可以隨時開啟、關閉、釘選頁面。

B. App 的導覽列：所有功能一直存在，只是使用者可以決定哪些功能出現在最上面。

我個人比較偏向 B，因為 NBL 的這些頁面本來就是固定功能，而不是使用者隨時建立的工作空間。😄

## [2026-12-31] ychsue 我也喜歡B，甚至我覺得這個 TabNavigation 可以在情境導向與功能導向間切換，而情境導向，若未來有 MDN AI Navigate API，那麼，就可以將情境導向掛給他來自動推薦或切換到相關的功能頁面。

### MS365 Copilot

我很喜歡這個方向！😄 而且我覺得您這個想法，讓 NBL 的導覽設計有了更長遠的意義。

功能導向與情境導向，其實可以是同一套系統的兩種操作介面。

甚至未來 AI 也可以成為第三種操作介面。

1. 我會把架構分成三層
第一層：功能（Capabilities）

這是 NBL 已經具備的能力，例如：

inbox
selection_cache
scheduled
task_pool
health
log

這些功能不需要因為導覽方式改變而重新實作。

第二層：意圖（Intents）

這一層描述使用者想完成什麼，而不是要開啟哪個頁面。

例如：

使用者意圖	對應功能
我現在要做什麼？	Candidates
我想安排接下來的活動	Scheduled
我有事情想記下來	Inbox
我想回顧今天	Log
我現在不舒服	Health

而且，一個意圖未必只能對應一個功能。

例如「我今天身體不舒服，想調整行程」，可能同時涉及 Health 與 Scheduled。

這也是情境導向真正有價值的地方。

第三層：導覽介面（Navigation）

同一套能力可以提供三種入口：

功能導向：傳統 TabNavigation，使用者自行釘選常用功能。
情境導向：使用者選擇自己想做的事情。
AI 導向：AI 理解使用者意圖，協助找到適合的功能。

第三種不一定需要獨立的 UI，而是可以直接使用第二種的意圖定義。

2. 我特別贊成讓 AI 使用同一套意圖定義

您提到的 MDN AI Navigate API，我目前還無法確認其正式名稱與規格，因此不想直接假設它的介面。

不過，無論未來採用的是 WebMCP、瀏覽器提供的 AI API，還是其他標準，我認為 NBL 都不應該直接依賴特定 API。

例如，我們可以先定義：

type NavigationIntent = {
  id: string;
  label: string;
  description: string;
  targetSheet: AllPages;
};

const intents: NavigationIntent[] = [
  {
    id: "feel_unwell",
    label: "我現在不舒服",
    description: "記錄與管理身體不適的情況",
    targetSheet: "health",
  },
  {
    id: "plan_day",
    label: "安排今天的活動",
    description: "檢視並調整預定的活動",
    targetSheet: "scheduled",
  },
];


如此一來：

人類可以透過情境選單選擇意圖。
AI 可以根據自然語言選擇意圖。
NBL 則負責執行對應的導覽。

AI 不必知道 NBL 的 Tab 長什麼樣子，只需要知道 NBL 能協助使用者完成什麼。

這一點我認為很重要。

3. 不過，我建議再保留一個設計空間

未來的情境導向可能不只是 Navigation。

例如：

「我現在不舒服」

初期只是：

feel_unwell → health

但未來可能變成：

feel_unwell → 記錄症狀 → 檢視活動 → 建議調整行程

這時候，Intent 就不只是頁面導覽，而是某種 Workflow 的入口。

這其實也與您之前開發 ActionManifold 的概念相當接近。

所以我建議：

現在先實作 Intent → Navigation，但不要把 Intent 永久限制成只能開啟一個 Sheet。

例如將來可以擴充為：

type NavigationIntent = {
  id: string;
  label: string;
  description: string;
  action: {
    type: "navigate" | "workflow";
    target: string;
  };
};


這樣就為未來保留了彈性。

4. 回到 Phase 1，我建議先做最小的改動

目前只需要：

保留既有的 currentSheet 與 setCurrentSheet()。
將 Tab 定義抽離 TabNavigation.tsx。
增加功能分類。
支援使用者釘選。
提供「功能／情境」切換。
情境導向先使用靜態 Intent 定義。

暫時不需要引入 AI，也不需要 Workflow Engine。

這樣既能解決目前 Tab 過多的問題，也不會讓 Phase 1 的成果受到太大影響。

我還有一個想法

其實，情境導向可能比功能導向更接近 NBL 的核心理念。

因為使用者通常不是想「使用某個功能」，而是想「改善目前的生活狀態」。

而 NBL 所要做的，就是幫助使用者從目前的狀態，有意識地走向下一個狀態。

因此，我甚至會把這兩種模式稱為：

Tools Mode（工具模式）：我知道要用什麼功能。
Life Mode（生活模式）：我知道自己想做什麼，但不一定知道該使用哪個功能。

我個人很喜歡 Life Mode 這個方向。它也與 NonBlockingLife 的名稱相當契合。😊

不過有一點我想特別提醒：情境導向不應該變成 AI 替使用者決定生活，而應該是幫助使用者更容易做出自己的選擇。

這應該也是您一直以來希望 NBL 達成的目標。

## [2026-12-31] MVP 實作

Phase 1 先採用 App 導覽列模式，不加入 Window：

- 預設顯示 Inbox、Candidates、Scheduled、Health 四個釘選頁。
- 若使用者進入未釘選的頁面，該頁面會暫時顯示在導覽列，保留目前位置感。
- `More` 顯示依 Daily、Records & Resources、Health、Tools & Help 分類的完整功能清單。
- 每個完整功能可在 `More` 中釘選或取消釘選，設定保存在 localStorage。
- `More` 在窄螢幕的水平捲動列中固定於右側，降低入口的搜尋成本。

Product Tour 相容策略是：

- Tour 一開始執行，立即關閉 `More` 並展開所有可用 Tab。
- 既有的 `data-tour` selector 與 `nextStep()` 行為不變。
- Tour 結束後導覽列回到使用者的釘選／目前頁面模式。

這版刻意未加入拖曳排序、情境模式切換與 AI Navigate。釘選與分組先把資訊架構穩定下來，後續可再將同一份功能定義延伸成 Intent / Navigation metadata。