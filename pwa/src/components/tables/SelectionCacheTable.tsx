import { InterruptConfirmDialog } from "../InterruptConfirmDialog";
import { TaskSearchDialog } from "../TaskSearchDialog";
import {
  useMemo,
  useState,
  useEffect,
  useCallback,
  type TouchEvent,
} from "react";
import {
  createColumnHelper,
  flexRender,
  getCoreRowModel,
  useReactTable,
} from "@tanstack/react-table";
import { applyChange, db } from "../../db/index";
import type {
  Dashboard,
  SelectionCacheItem,
  ScheduledItem,
} from "../../db/schema";
import {
  calculateCandidates,
  minutesToTimeString,
} from "../../utils/candidateUtils";
import { checkScheduledTimers } from "../../utils/checkTimers";
import {
  endTask,
  getRunningTask,
  interruptTask,
  MAX_RECORD_DURATION_MINUTES,
  recordTaskEvent,
  startTask,
} from "../../utils/taskFlow";
import { useAppStore } from "../../store/appStore";
import { TableHelpDialog } from "../TableHelpDialog";
import { BaseDialog } from "./BaseDialog";
import { useResponsiveTable } from "../../hooks/useResponsiveTable";
import { useT } from "../../i18n";
import type { SheetName } from "../../hooks/useUrlAction";
import {
  handleDialogActionTouchEnd,
  handleDialogTextFieldInteractionEnd,
  resetDialogTextInteractionState,
} from "../../utils/dialogInteractionUtils";
import { useDialogStore } from "../../store/dialogStore";
import { useDebouncedState } from "../../hooks/useDebouncedState";
import { notifies } from "../../utils/notification";
import { showTimer } from "../../utils/shortcutUtils";
import {
  mapScheduledToUnifiedItem,
  mapIcsToUnifiedItem,
  UnifiedTypeName,
} from "../../utils/icsAdapter";
import { useMarkdown } from "../../hooks/useMarkdown";
import { ExternalA } from "../ExternalA";
import {
  canEditTaskWarningNote,
  getLifeGoalText,
  getTaskWarningNote,
  saveLifeGoalText,
  saveTaskWarningNote,
  shouldShowStopWarning,
} from "../../utils/stopWarning";

const DEV_CLIENT_ID = "dev-selection-cache";
const columnHelper = createColumnHelper<SelectionCacheItem>();

function mapSourceToSheet(source?: string): SheetName | null {
  if (source === "Task_Pool") return "task_pool";
  if (["Scheduled", "ICS_Event"].includes((source as UnifiedTypeName) ?? ""))
    return "scheduled";
  if (source === "Micro_Tasks") return "micro_tasks";
  return null;
}

export function SelectionCacheTable() {
  // console.log(
  //   "[SelectionCacheTable] Re-render triggered!",
  //   new Date().toISOString(),
  // );

  const [rows, setRows] = useDebouncedState<SelectionCacheItem[]>([], 300); // 防抖 300ms，避免頻繁更新 UI
  const [loading, setLoading] = useState(true);
  const [columnVisibility, setColumnVisibility] = useState<
    Record<string, boolean>
  >({
    taskId: false,
    score: false,
  });
  const [refreshing, setRefreshing] = useState(false);
  const [showHelp, setShowHelp] = useState(false);
  const { isMobile } = useResponsiveTable();

  // 使用 Zustand 全域狀態管理
  const showStartDialog = useAppStore((state) => state.showStartDialog);
  const setShowStartDialog = useAppStore((state) => state.setShowStartDialog);
  const editingCandidate = useAppStore((state) => state.editingCandidate);
  const setEditingCandidate = useAppStore((state) => state.setEditingCandidate);
  const showEndDialog = useAppStore((state) => state.showEndDialog);
  const setShowEndDialog = useAppStore((state) => state.setShowEndDialog);
  const isInterruptMode = useAppStore((state) => state.isInterruptMode);
  const setIsInterruptMode = useAppStore((state) => state.setIsInterruptMode);
  const lastRemoteSyncTime = useAppStore((state) => state.lastRemoteSyncTime);

  const setRunningTask = useAppStore((state) => state.setRunningTask);
  const runningTask = useAppStore((state) => state.runningTask);
  const loadRunningTask = useAppStore((state) => state.loadRunningTask);

  const currentSheet = useAppStore((state) => state.currentSheet);
  const setCurrentSheet = useAppStore((state) => state.setCurrentSheet);
  const setPendingEditIntent = useAppStore(
    (state) => state.setPendingEditIntent,
  );

  const showTaskSearchDialog = useAppStore(
    (state) => state.showTaskSearchDialog,
  );
  const setShowTaskSearchDialog = useAppStore(
    (state) => state.setShowTaskSearchDialog,
  );
  const setTaskSearchInitQuery = useAppStore(
    (state) => state.setTaskSearchInitQuery,
  );

  const [showInterruptConfirmDialog, setShowInterruptConfirmDialog] =
    useState(false);

  const t = useT();

  // 本地狀態（非持久化）
  const [startNote, setStartNote] = useState("");
  const [recordDuration, setRecordDuration] = useState("");
  const [endNote, setEndNote] = useState("");
  const [warning, setWarning] = useState("");
  const [takeTime, setTakeTime] = useState("");
  const [jumpToSourceChecked, setJumpToSourceChecked] = useState(false);
  const [showRecordDialog, setShowRecordDialog] = useState(false);
  const [conflictScheduled, setConflictScheduled] = useState<ScheduledItem[]>(
    [],
  );
  const [stopWarningCandidate, setStopWarningCandidate] =
    useState<SelectionCacheItem | null>(null);
  const [stopWarningGoal, setStopWarningGoal] = useState("");
  const [stopWarningNote, setStopWarningNote] = useState("");
  const [stopWarningLoading, setStopWarningLoading] = useState(false);
  const [stopWarningSaving, setStopWarningSaving] = useState(false);

  const globalDialogConfig = useDialogStore((state) => state.dialogConfig);
  const [isInitialLoaded, setIsInitialLoaded] = useState(false);

  const locale = useAppStore((state) => state.locale);
  const { content: selectionCacheHelpContent } = useMarkdown(
    "selection_cache",
    locale,
  );

  const handleDialogButtonTouchEnd = useCallback(
    (event: TouchEvent<HTMLButtonElement>, action: () => void) => {
      if (event.currentTarget.disabled) return;
      handleDialogActionTouchEnd(event, action);
    },
    [],
  );

  const updateTakeTime = useCallback((task: Dashboard | null) => {
    if (!task?.startAt) {
      setTakeTime("");
      return;
    }

    const now = Date.now();
    const elapsed = Math.floor((now - task.startAt) / 60000);
    setTakeTime(minutesToTimeString(Math.max(0, elapsed)));
  }, []);

  // 初始載入
  useEffect(() => {
    if (currentSheet !== "selection_cache") return; //因為 focus 會與WebView 的 focus 機制衝突，她可以有頁面，卻沒有 focus，點了才 focus
    const refresh = async () => {
      await loadCandidates();
      await loadRunningTask();
      await handleRefreshCandidates(); //想說當進入此頁面的一開始就讓它更新
      setIsInitialLoaded(true);
    };
    refresh(); //進來就執行
    // 在 visibilitychange 與 focus 事件中也會觸發更新，避免長時間停留在此頁面時，候選任務列表過舊
    const handleVisibilityChange = () => {
      if (!document.hidden) {
        refresh();
      }
    };
    // window.addEventListener("focus", refresh);
    document.addEventListener("visibilitychange", handleVisibilityChange);
    return () => {
      // window.removeEventListener("focus", refresh);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
    };
  }, [currentSheet]);

  // 強制在更新後刷新候選任務列表
  useEffect(() => {
    if (lastRemoteSyncTime) {
      handleRefreshCandidates().catch(console.error);
      console.log("Last remote sync time:", lastRemoteSyncTime);
    }
  }, [lastRemoteSyncTime]);

  // 當有運行中的任務時，自動顯示 EndDialog（除非是通過 URL action 觸發）
  useEffect(() => {
    if (!isInitialLoaded) return;
    console.log("Initial load complete, updating end dialog state.");
    setShowEndDialog(!!runningTask || isInterruptMode);
    updateTakeTime(runningTask);
  }, [
    runningTask,
    isInterruptMode,
    isInitialLoaded,
    setShowEndDialog,
    updateTakeTime,
  ]);

  // 若使用者切到別的瀏覽器分頁再回來，或停留在本頁一段時間，仍可更新已執行時間
  useEffect(() => {
    if (currentSheet !== "selection_cache") return; //因為 focus 會與WebView 的 focus 機制衝突，她可以有頁面，卻沒有 focus，點了才 focus
    if (!runningTask) {
      setTakeTime("");
      return;
    }

    const refresh = () => updateTakeTime(runningTask);

    // 先更新一次，避免剛回到頁面時顯示舊值
    refresh();

    const intervalId = window.setInterval(refresh, 30000);
    const handleVisibilityChange = () => {
      if (!document.hidden) {
        refresh();
      }
    };

    // window.addEventListener("focus", refresh);
    document.addEventListener("visibilitychange", handleVisibilityChange);

    return () => {
      window.clearInterval(intervalId);
      // window.removeEventListener("focus", refresh);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
    };
  }, [runningTask, updateTakeTime, currentSheet]);

  useEffect(() => {
    if (!showStartDialog && !showEndDialog && !showRecordDialog) {
      resetDialogTextInteractionState();
    }

    return () => {
      resetDialogTextInteractionState();
    };
  }, [showStartDialog, showEndDialog, showRecordDialog]);

  const loadCandidates = useCallback(async () => {
    try {
      setLoading(true);
      const data = await db.selection_cache.toArray();
      // 按得分降序排列
      const sorted = data.sort((a, b) => {
        const aInterrupted = a.status === "INTERRUPTED" ? 1 : 0;
        const bInterrupted = b.status === "INTERRUPTED" ? 1 : 0;
        if (bInterrupted !== aInterrupted) return bInterrupted - aInterrupted;
        return (b.score || 0) - (a.score || 0);
      });
      setRows(sorted);
    } catch (err) {
      console.error("Failed to load selection cache:", err);
      setRows([]);
    } finally {
      setLoading(false);
    }
  }, [setLoading, setRows]);

  // 刷新候選任務列表
  const handleRefreshCandidates = useCallback(async () => {
    try {
      setRefreshing(true);

      // 1. 先檢查 Scheduled 任務的狀態（checkTimers 邏輯）
      const awokenTaskIds = await checkScheduledTimers();
      if (awokenTaskIds.length > 0) {
        console.log(`🔔 喚醒了 ${awokenTaskIds.length} 個 Scheduled 任務`);
      }

      // 2. 從各表讀取最新數據
      const poolData = await db.task_pool.toArray();
      const scheduledData = await db.scheduled.toArray();
      const icsEventsData = await db.ics_events.toArray();
      const icsSourceData = await db.ics_sources.toArray();
      const microTasksData = await db.micro_tasks.toArray();
      const unifiedCalendarData = [
        ...scheduledData.map(mapScheduledToUnifiedItem),
        ...icsEventsData.map((item) =>
          mapIcsToUnifiedItem(
            item,
            icsSourceData.find((source) => source.sourceId === item.sourceId),
          ),
        ),
      ];

      // 3. 計算候選
      const { candidates, resetPoolTaskIds, totalMinsPool } =
        calculateCandidates(poolData, unifiedCalendarData, microTasksData);

      // 4. 如果有需要歸零的任務，更新 task_pool
      if (resetPoolTaskIds.length > 0) {
        for (const taskId of resetPoolTaskIds) {
          await applyChange({
            table: "task_pool",
            recordId: taskId,
            op: "update",
            patch: { spentTodayMins: 0, usedTodayCount: 0 },
            clientId: DEV_CLIENT_ID,
          });
        }
      }

      await db.transaction("rw", db.selection_cache, async () => {
        // 5. 清空並重寫 selection_cache
        await db.selection_cache.clear();
        const cacheItems: SelectionCacheItem[] = candidates.map((c) => ({
          taskId: c.taskId,
          title: c.title,
          score: c.score,
          source: c.source,
          status: c.status,
          totalMinsInPool: totalMinsPool,
          focusTime: c.focusTime,
          url: c.url,
          deadline: c.deadline,
          usedTodayCount: c.usedTodayCount,
        }));

        if (cacheItems.length > 0) {
          await db.selection_cache.bulkAdd(cacheItems);
        }
      });

      // 7. 偵測 Scheduled 衝突： WAITING/PENDING 且 nextRun > deadline
      const now = Date.now();
      const conflicts = scheduledData.filter(
        (t) =>
          (t.status === "WAITING" || t.status === "PENDING") &&
          t.nextRun != null &&
          t.deadline != null &&
          t.nextRun > t.deadline &&
          t.deadline < now, // 到期才展示，請使用者修改
      );
      setConflictScheduled(conflicts);

      // 6. 重新加載顯示
      await loadCandidates();
    } catch (err) {
      console.error("Failed to refresh candidates:", err);
    } finally {
      setRefreshing(false);
    }
  }, [setRefreshing, loadCandidates, setConflictScheduled]);

  const openStartTaskDialog = (taskId: string) => {
    setEditingCandidate(taskId);
    setStartNote("");
    setRecordDuration("");
    setShowStartDialog(true);
  };

  // 點擊任務行，必要時先開啟低分⛔提醒。
  const handleRowClick = async (taskId: string) => {
    DEBUG: {
      console.log(
        "[SelectionCacheTable] handleRowClick被觸發, taskId:",
        taskId,
        "目前 runningTask:",
        runningTask,
      );
    }
    if (runningTask) {
      console.warn("[SelectionCacheTable] 點擊被攔截：因為 runningTask 存在");
      setWarning(t("candidates.warnAlreadyRunning"));
      return;
    }

    const candidate = rows.find((row) => row.taskId === taskId);
    if (!candidate) return;
    if (!shouldShowStopWarning(candidate)) {
      openStartTaskDialog(taskId);
      return;
    }

    setStopWarningCandidate(candidate);
    setStopWarningGoal("");
    setStopWarningNote("");
    setStopWarningLoading(true);
    try {
      const [goal, note] = await Promise.all([
        getLifeGoalText(),
        getTaskWarningNote(candidate),
      ]);
      setStopWarningGoal(goal);
      setStopWarningNote(note);
    } catch (error) {
      console.error("Failed to load stop warning:", error);
      setStopWarningCandidate(null);
      setWarning(t("stopWarning.loadError"));
    } finally {
      setStopWarningLoading(false);
    }
  };

  const saveStopWarning = async (): Promise<boolean> => {
    if (!stopWarningCandidate || stopWarningSaving) return false;

    setStopWarningSaving(true);
    try {
      await Promise.all([
        saveLifeGoalText(stopWarningGoal),
        saveTaskWarningNote(stopWarningCandidate, stopWarningNote),
      ]);
      setWarning("");
      return true;
    } catch (error) {
      console.error("Failed to save stop warning:", error);
      setWarning(t("stopWarning.saveError"));
      return false;
    } finally {
      setStopWarningSaving(false);
    }
  };

  const handleSaveStopWarning = async () => {
    const saved = await saveStopWarning();
    if (saved) setStopWarningCandidate(null);
  };

  const handleContinueStopWarning = async () => {
    const candidate = stopWarningCandidate;
    if (!candidate || !(await saveStopWarning())) return;

    setStopWarningCandidate(null);
    openStartTaskDialog(candidate.taskId);
  };

  const parseRecordDurationInput = (
    input: string,
  ): { duration?: number; error?: string } => {
    const trimmed = input.trim();
    if (!trimmed) {
      return {};
    }

    const parsed = Number(trimmed);
    if (!Number.isFinite(parsed) || parsed < 0) {
      return { error: "補記時長必須是 0 以上的數字。" };
    }

    const floored = Math.floor(parsed);
    if (floored > MAX_RECORD_DURATION_MINUTES) {
      return {
        error: `補記時長上限為 ${MAX_RECORD_DURATION_MINUTES} 分鐘。`,
      };
    }

    return { duration: floored };
  };

  // 確認開始任務
  const handleConfirmStart = async () => {
    if (!editingCandidate) return;

    try {
      const selectedTask = rows.find((r) => r.taskId === editingCandidate);
      if (!selectedTask) return;

      const result = await startTask(selectedTask, startNote);
      if (result.status !== "success") {
        setWarning(result.message);
        return;
      }

      // 清空對話框
      setShowStartDialog(false);
      setEditingCandidate(null);
      setStartNote("");
      setRecordDuration("");
      setWarning("");
      await loadRunningTask();

      notifies.taskStarted(
        selectedTask.title ?? selectedTask.taskId ?? "",
        locale,
        selectedTask.focusTime ?? 30,
      );
      // 可選：自動刷新候選列表，或讓用戶手動刷新
      // await handleRefreshCandidates()
    } catch (err) {
      console.error("Failed to start task:", err);
    }
  };

  const handleRecordOnly = async () => {
    setShowStartDialog(false);
    setShowRecordDialog(true);
  };

  const handleCancelRecordDialog = () => {
    setShowRecordDialog(false);
    setShowStartDialog(true);
  };

  const handleConfirmRecordOnly = async () => {
    if (!editingCandidate) return;

    try {
      const selectedTask = rows.find((r) => r.taskId === editingCandidate);
      if (!selectedTask) return;

      const durationResult = parseRecordDurationInput(recordDuration);
      if (durationResult.error) {
        setWarning(durationResult.error);
        return;
      }

      const result = await recordTaskEvent(
        selectedTask,
        startNote,
        durationResult.duration,
      );
      if (result.status !== "success") {
        setWarning(result.message);
        return;
      }

      setShowStartDialog(false);
      setShowRecordDialog(false);
      setEditingCandidate(null);
      setStartNote("");
      setRecordDuration("");
      setWarning("");
      await handleRefreshCandidates();
    } catch (err) {
      console.error("Failed to record task event:", err);
    }
  };

  const handleConfirmEnd = async () => {
    try {
      const title = "✅" + (runningTask?.title ?? runningTask?.taskId ?? "");
      notifies.taskEnded(title, locale);

      const result = await endTask(endNote);
      if (result.status !== "success") {
        setWarning(result.message);
        return;
      }
      setEndNote("");
      setWarning("");
      setShowEndDialog(false);
      setIsInterruptMode(false);
      await loadRunningTask();
      await handleRefreshCandidates();

      // 若有勾選「結束後跳轉來源」
      if (jumpToSourceChecked && runningTask) {
        handleJumpToSourceEditor(runningTask);
        setJumpToSourceChecked(false); // 重置
      }
    } catch (err) {
      console.error("Failed to end task:", err);
    }
  };

  const handleInterrupt = async () => {
    try {
      const result = await interruptTask(endNote);
      if (result.status !== "success") {
        setWarning(result.message);
        return;
      }
      const body = t("interrupt.confirm.notify", {
        task: runningTask?.title ?? runningTask?.taskId ?? "🧠 ",
      });
      const title = t("candidates.interrupt");
      notifies.taskStarted(title, body, runningTask?.focusTime ?? 30);
      if ("payload" in result && result.payload) {
        setRunningTask(result.payload as Dashboard);
      }
      setEndNote("");
      setWarning("");
      setShowEndDialog(true);
      setIsInterruptMode(true);
      await loadRunningTask();
      await handleRefreshCandidates();
    } catch (err) {
      console.error("Failed to interrupt task:", err);
    }
  };

  const handleInterruptClick = () => {
    setShowInterruptConfirmDialog(true);
  };

  const handleOpenTaskSearch = () => {
    setTaskSearchInitQuery("");
    setShowTaskSearchDialog(true);
  };

  const handleJumpToSourceEditor = useCallback(
    (item: SelectionCacheItem) => {
      const sourceSheet = mapSourceToSheet(item.source);
      if (!sourceSheet) return;

      setPendingEditIntent({ sheet: sourceSheet, taskId: item.taskId });
      setCurrentSheet(sourceSheet);
    },
    [setCurrentSheet, setPendingEditIntent],
  );

  const columns = useMemo(
    () => [
      columnHelper.accessor("taskId", {
        header: t("col.taskId"),
        size: 90,
      }),
      columnHelper.accessor("title", {
        header: t("col.title"),
        size: 300,
        cell: (info) => {
          const score = info.row.original.score ?? 0;
          let titleClassName =
            score < 5
              ? "bg-green-500"
              : score > 200
                ? "bg-red-400"
                : "bg-white-900";
          if (info.row.original.title?.includes("⛔")) {
            titleClassName =
              score < 10 ? "bg-gray-300 line-through" : titleClassName;
          }
          const url = info.row.original.url;
          const hasUrl = url && url !== "None" && url !== "";

          // Deadline badge
          const deadline = info.row.original.deadline;
          let deadlineBadge: React.ReactNode = null;
          if (deadline) {
            const daysUntil = (deadline - Date.now()) / (1000 * 60 * 60 * 24);
            if (daysUntil < 0) {
              const days = Math.ceil(Math.abs(daysUntil));
              titleClassName = "bg-red-600 text-white";
              deadlineBadge = (
                <span className="ml-1 px-1.5 py-0.5 rounded text-xs font-bold bg-red-700 text-white whitespace-nowrap">
                  🔴 {t("badge.overdue", { n: days })}
                </span>
              );
            } else if (daysUntil < 1) {
              titleClassName = "bg-orange-400 text-white";
              deadlineBadge = (
                <span className="ml-1 px-1.5 py-0.5 rounded text-xs font-bold bg-orange-500 text-white whitespace-nowrap">
                  🟠 {t("badge.dueToday")}
                </span>
              );
            } else if (daysUntil <= 3) {
              if (titleClassName === "bg-white-900")
                titleClassName = "bg-orange-200";
              const days = Math.ceil(daysUntil);
              deadlineBadge = (
                <span className="ml-1 px-1.5 py-0.5 rounded text-xs font-semibold bg-yellow-200 text-yellow-800 whitespace-nowrap">
                  🟡 {t("badge.dueDays", { n: days })}
                </span>
              );
            } else if (daysUntil <= 7) {
              const days = Math.ceil(daysUntil);
              deadlineBadge = (
                <span className="ml-1 px-1.5 py-0.5 rounded text-xs bg-gray-100 text-gray-500 whitespace-nowrap">
                  {t("badge.dueDays", { n: days })}
                </span>
              );
            }
          }

          const usedTodayCount = info.row.original.usedTodayCount;
          const usedTodayBadge =
            info.row.original.source === "Task_Pool" &&
            usedTodayCount != null &&
            usedTodayCount > 0 ? (
              <span className="ml-1 px-1.5 py-0.5 rounded text-xs bg-blue-100 text-blue-700 whitespace-nowrap">
                {t("badge.todayCount", { n: usedTodayCount })}
              </span>
            ) : null;

          return (
            <span className="flex items-center gap-1">
              <span className={titleClassName + " px-2 py-1 rounded"}>
                {info.getValue()}
              </span>
              {deadlineBadge}
              {usedTodayBadge}
              {hasUrl && (
                <ExternalA
                  href={url}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={(e) => e.stopPropagation()}
                  className="text-base hover:opacity-70"
                  title={url}
                >
                  🔗
                </ExternalA>
              )}
            </span>
          );
        },
      }),
      columnHelper.accessor("score", {
        header: t("col.score"),
        size: 70,
        cell: (info) => (
          <span className="font-semibold text-blue-600">
            {Math.round(info.getValue() || 0)}
          </span>
        ),
      }),
      columnHelper.accessor("source", {
        header: t("col.source"),
        size: 100,
        cell: (info) => {
          const source = info.getValue();
          if (typeof source !== "string") {
            return <span>{t("col.unknown")}</span>;
          }
          const item = info.row.original;
          const sourceSheet = mapSourceToSheet(source);
          const canJump = !!sourceSheet;
          const emoji: Record<string, string> = {
            Task_Pool: "🎯",
            Scheduled: "🔔",
            ICS_Event: "📅",
            Micro_Tasks: "⚡",
          };
          return (
            <button
              type="button"
              disabled={!canJump}
              onClick={(event) => {
                event.stopPropagation();
                handleJumpToSourceEditor(item);
              }}
              className="inline-flex items-center gap-1 rounded px-1 py-0.5 hover:bg-blue-100 hover:text-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
              title={canJump ? `前往 ${source}: ${item.taskId} 編輯頁` : source}
            >
              {emoji[source] || "📝"} {source}
            </button>
          );
        },
      }),
    ],
    [handleJumpToSourceEditor, t],
  );

  const table = useReactTable({
    data: rows,
    columns,
    getCoreRowModel: getCoreRowModel(),
    state: {
      columnVisibility,
    },
    onColumnVisibilityChange: setColumnVisibility,
  });

  if (loading) {
    return (
      <div className="p-4 text-center text-gray-500">
        {t("candidates.loading")}
      </div>
    );
  }

  return (
    <div className="p-4" data-tour="selection-cache-intro">
      {/* 工具欄 */}
      <div className="mb-4 flex items-center gap-2">
        <button
          onClick={handleRefreshCandidates}
          disabled={refreshing}
          className="px-4 py-2 bg-blue-500 text-white rounded hover:bg-blue-600 disabled:opacity-50"
        >
          {refreshing
            ? t("candidates.refreshing")
            : `🔄 ${t("candidates.refresh")}`}
        </button>
        {isMobile ? (
          <button
            onClick={() => setShowHelp(true)}
            className="px-3 py-2 border border-gray-300 rounded hover:bg-gray-100"
          >
            ❓
          </button>
        ) : (
          <button
            onClick={() => setShowHelp(true)}
            className="px-3 py-2 border border-gray-300 rounded hover:bg-gray-100"
          >
            {t("candidates.help")}
          </button>
        )}
        <span className="text-sm text-gray-600">
          {t("candidates.count", { n: rows.length })}
        </span>
        {warning && <span className="text-sm text-red-600">{warning}</span>}
        <button
          onClick={handleInterruptClick}
          className="flex-1 px-4 py-2 border border-amber-300 text-amber-800 rounded hover:bg-amber-100"
        >
          ⚡ {isMobile ? "" : t("candidates.interrupt")}
        </button>
      </div>

      {/* Scheduled 衝突區塊 */}
      {conflictScheduled.length > 0 && (
        <div className="mb-4 border border-amber-300 rounded-lg bg-amber-50">
          <div className="px-4 py-2 bg-amber-100 rounded-t-lg flex items-center gap-2">
            <span className="text-amber-700 font-semibold text-sm">
              ⚠️ {t("conflict.warning", { n: conflictScheduled.length })}
            </span>
            <span className="text-xs text-amber-600">{t("conflict.hint")}</span>
          </div>
          <ul className="divide-y divide-amber-200">
            {conflictScheduled.map((t) => {
              const nextRunStr = t.nextRun
                ? new Date(t.nextRun).toLocaleDateString("zh-TW", {
                    month: "numeric",
                    day: "numeric",
                    hour: "2-digit",
                    minute: "2-digit",
                  })
                : "?";
              const deadlineStr = t.deadline
                ? new Date(t.deadline).toLocaleDateString("zh-TW", {
                    month: "numeric",
                    day: "numeric",
                  })
                : "?";
              return (
                <li
                  key={t.taskId}
                  onClick={() => {
                    setPendingEditIntent({
                      sheet: "scheduled",
                      taskId: t.taskId,
                    });
                    setCurrentSheet("scheduled");
                  }}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      setPendingEditIntent({
                        sheet: "scheduled",
                        taskId: t.taskId,
                      });
                      setCurrentSheet("scheduled");
                    }
                  }}
                  className="px-4 py-2 flex items-center gap-2 text-sm cursor-pointer hover:bg-amber-100 transition-colors"
                >
                  <span className="font-medium text-amber-900">
                    {t.title || t.taskId}
                  </span>
                  <span className="text-amber-600 text-xs">
                    排程 {nextRunStr} &gt; 截止 {deadlineStr}
                  </span>
                </li>
              );
            })}
          </ul>
        </div>
      )}

      {/* 表格 */}
      {rows.length === 0 ? (
        <div className="p-4 text-center text-gray-500">
          {t("candidates.empty")}
        </div>
      ) : (
        <div className="overflow-x-auto border border-gray-200 rounded">
          <table className="w-full border-collapse text-sm">
            <thead className="bg-gray-100">
              {table.getHeaderGroups().map((headerGroup) => (
                <tr key={headerGroup.id}>
                  {headerGroup.headers.map((header) => (
                    <th
                      key={header.id}
                      className="p-2 text-left border-b border-gray-200 font-semibold"
                      style={{ width: header.getSize() }}
                    >
                      {flexRender(
                        header.column.columnDef.header,
                        header.getContext(),
                      )}
                    </th>
                  ))}
                </tr>
              ))}
            </thead>
            <tbody>
              {table.getRowModel().rows.map((row) => (
                <tr
                  key={row.id}
                  onClick={() => void handleRowClick(row.original.taskId)}
                  // onTouchEnd={(e) => { // 不能這樣，因為會導致整個點擊都被她吃了，因此，無法打開URL 與 Source
                  //   e.preventDefault(); // 避免onClick 被觸發
                  //   handleRowClick(row.original.taskId);
                  // }}
                  role="button"
                  tabIndex={runningTask ? -1 : 0}
                  onKeyDown={(event) => {
                    if (runningTask) return;
                    if (event.key === "Enter" || event.key === " ") {
                      event.preventDefault();
                      void handleRowClick(row.original.taskId);
                    }
                  }}
                  className={`border-b border-gray-200 touch-manipulation transition-transform focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-400 focus-visible:ring-offset-1 ${
                    row.original.status === "INTERRUPTED"
                      ? "bg-amber-50 border-l-4 border-l-amber-400"
                      : ""
                  } ${
                    runningTask
                      ? "opacity-60 cursor-not-allowed"
                      : "hover:bg-blue-50 hover:shadow-sm cursor-pointer active:scale-95 active:bg-blue-100"
                  }`}
                  style={{ transformOrigin: "center" }}
                >
                  {row.getVisibleCells().map((cell) => (
                    <td
                      key={cell.id}
                      className="p-2"
                      style={{ width: cell.column.getSize() }}
                    >
                      {flexRender(
                        cell.column.columnDef.cell,
                        cell.getContext(),
                      )}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* 結束任務對話框 */}
      <BaseDialog
        isOpen={
          showEndDialog &&
          !showInterruptConfirmDialog &&
          !showTaskSearchDialog &&
          !!!globalDialogConfig
        }
        onClose={() => {}}
      >
        <div className="bg-white rounded-lg shadow-lg p-6">
          <div className="flex items-center mb-4">
            {/* 若 isInterrupt === true 就顯示 interrupt 的 icon，否則顯示正在執行某任務中 */}
            {isInterruptMode ? (
              <span
                className={`text-2xl mr-2 ${isInterruptMode ? "text-yellow-500" : "text-amber-500"}`}
              >
                "⚠️"
              </span>
            ) : (
              <button
                className={`text-2xl mr-2 ${isInterruptMode ? "text-yellow-500" : "text-amber-500"}`}
                onClick={showTimer}
              >
                ⏳
              </button>
            )}
            <h2 className="text-lg font-bold mb-4 text-amber-900">
              {t("endTask.title")}
            </h2>
            <span className="ml-auto">
              {/* 擺到右邊 */}
              {runningTask && takeTime
                ? t("endTask.elapsed", { time: takeTime })
                : ""}
            </span>
          </div>

          {runningTask ? (
            <>
              <div className="text-sm text-amber-900 font-semibold">
                {t("endTask.nowRunning")}
                {runningTask.taskId}
                {runningTask.title ? ` - ${runningTask.title}` : ""}
              </div>
              <div className="mt-3">
                <label
                  htmlFor="note_end"
                  className="block text-sm font-semibold mb-1 text-amber-900"
                >
                  {t("endTask.noteLabel")}
                </label>
                <textarea
                  id="note_end"
                  value={endNote}
                  onChange={(e) => setEndNote(e.target.value)}
                  onBlur={handleDialogTextFieldInteractionEnd}
                  className="w-full px-3 py-2 border rounded focus:outline-none focus:border-amber-500"
                  rows={3}
                  placeholder={t("endTask.notePlaceholder")}
                />
              </div>
              {/* 新增 checkbox */}
              <div className="mt-3 flex items-center">
                <input
                  id="jumpToSource"
                  type="checkbox"
                  checked={jumpToSourceChecked}
                  onChange={(e) => setJumpToSourceChecked(e.target.checked)}
                  className="mr-2"
                />
                <label
                  htmlFor="jumpToSource"
                  className="text-sm text-amber-900 select-none cursor-pointer"
                >
                  {/* 結束後自動跳轉到來源條目 */}
                  {t("endTask.jumpToSource")}
                </label>
              </div>
              <div className="flex gap-2 mt-6">
                <button
                  onClick={handleConfirmEnd}
                  onTouchEnd={(event) =>
                    handleDialogButtonTouchEnd(event, handleConfirmEnd)
                  }
                  className="flex-1 px-4 py-2 bg-amber-600 text-white rounded hover:bg-amber-700 transition-colors"
                >
                  {t("endTask.confirmBtn")}
                </button>
                <button
                  onClick={() => {
                    setCurrentSheet("inbox");
                  }}
                  onTouchEnd={(event) =>
                    handleDialogButtonTouchEnd(event, () => {
                      setCurrentSheet("inbox");
                    })
                  }
                  className="flex-1 px-4 py-2 border border-gray-300 rounded hover:bg-gray-50 transition-colors text-lg"
                >
                  📭
                </button>
                <button
                  onClick={handleInterruptClick}
                  onTouchEnd={(event) =>
                    handleDialogButtonTouchEnd(event, handleInterruptClick)
                  }
                  className="flex-1 px-4 py-2 border border-amber-300 text-amber-800 rounded hover:bg-amber-100 transition-colors text-lg"
                >
                  ⚡
                </button>
              </div>
            </>
          ) : (
            <div className="text-sm text-gray-500">{t("endTask.noTask")}</div>
          )}
        </div>
      </BaseDialog>

      <BaseDialog
        isOpen={!!stopWarningCandidate && !!!globalDialogConfig}
        onClose={() => {
          if (!stopWarningSaving) setStopWarningCandidate(null);
        }}
      >
        <div className="rounded-lg bg-white p-6 shadow-lg">
          <div className="mb-4 flex items-center">
            <span className="mr-2 text-2xl text-red-600">⛔</span>
            <h2 className="text-lg font-bold text-gray-900">
              {t("stopWarning.title")}
            </h2>
          </div>

          {stopWarningLoading ? (
            <div className="py-8 text-center text-sm text-gray-500">
              {t("stopWarning.loading")}
            </div>
          ) : (
            <>
              <p className="mb-4 text-sm text-gray-600">
                {t("stopWarning.description", {
                  task:
                    stopWarningCandidate?.title ??
                    stopWarningCandidate?.taskId ??
                    "",
                })}
              </p>

              <div className="space-y-4">
                <div>
                  <label
                    htmlFor="stop_warning_goal"
                    className="mb-1 block text-sm font-semibold text-gray-800"
                  >
                    {t("stopWarning.goalLabel")}
                  </label>
                  <textarea
                    id="stop_warning_goal"
                    value={stopWarningGoal}
                    onChange={(event) => setStopWarningGoal(event.target.value)}
                    onBlur={handleDialogTextFieldInteractionEnd}
                    className="w-full rounded border border-amber-300 px-3 py-2 focus:border-amber-500 focus:outline-none"
                    rows={4}
                    placeholder={t("stopWarning.goalPlaceholder")}
                  />
                </div>

                <div>
                  <label
                    htmlFor="stop_warning_note"
                    className="mb-1 block text-sm font-semibold text-gray-800"
                  >
                    {t("stopWarning.noteLabel")}
                  </label>
                  <textarea
                    id="stop_warning_note"
                    value={stopWarningNote}
                    onChange={(event) => setStopWarningNote(event.target.value)}
                    onBlur={handleDialogTextFieldInteractionEnd}
                    disabled={
                      !stopWarningCandidate ||
                      !canEditTaskWarningNote(stopWarningCandidate)
                    }
                    className="w-full rounded border border-amber-300 px-3 py-2 focus:border-amber-500 focus:outline-none disabled:cursor-not-allowed disabled:bg-gray-100 disabled:text-gray-500"
                    rows={3}
                    placeholder={t("stopWarning.notePlaceholder")}
                  />
                </div>
              </div>

              {warning && (
                <p className="mt-3 text-sm text-red-600">{warning}</p>
              )}

              <div className="mt-6 flex flex-wrap gap-2">
                <button
                  type="button"
                  disabled={stopWarningSaving}
                  onClick={() => setStopWarningCandidate(null)}
                  className="flex-1 rounded border border-gray-300 px-4 py-2 hover:bg-gray-50 disabled:opacity-50"
                >
                  {t("stopWarning.cancelBtn")}
                </button>
                <button
                  type="button"
                  disabled={stopWarningSaving}
                  onClick={() => void handleSaveStopWarning()}
                  className="flex-1 rounded border border-amber-300 px-4 py-2 text-amber-800 hover:bg-amber-50 disabled:opacity-50"
                >
                  {t("stopWarning.saveBtn")}
                </button>
                <button
                  type="button"
                  disabled={stopWarningSaving}
                  onClick={() => void handleContinueStopWarning()}
                  className="w-full rounded bg-red-600 px-4 py-2 text-white hover:bg-red-700 disabled:opacity-50"
                >
                  {t("stopWarning.continueBtn")}
                </button>
              </div>
            </>
          )}
        </div>
      </BaseDialog>

      {/* 開始任務對話框 */}
      <BaseDialog
        isOpen={showStartDialog && !!!globalDialogConfig}
        onClose={() => setShowStartDialog(false)}
      >
        <div className="bg-white rounded-lg shadow-lg p-6">
          <div className="flex items-center mb-4">
            {/* icon shows wanted to run selected task */}
            <span className="text-green-500 text-2xl mr-2">🚀</span>
            <h2 className="text-lg font-bold mb-4">{t("startTask.title")}</h2>
          </div>

          <div className="space-y-4">
            <div>
              <label
                htmlFor="task_id_start"
                className="block text-sm font-semibold mb-1"
              >
                {t("startTask.taskId")}
              </label>
              <input
                type="text"
                id="task_id_start"
                value={editingCandidate ?? ""}
                disabled
                className="w-full px-3 py-2 border border-gray-300 rounded bg-gray-100"
              />
            </div>

            <div>
              <label
                htmlFor="title_start"
                className="block text-sm font-semibold mb-1"
              >
                {t("startTask.taskTitle")}
              </label>
              <input
                type="text"
                id="title_start"
                value={
                  rows.find((r) => r.taskId === editingCandidate)?.title || ""
                }
                disabled
                className="w-full px-3 py-2 border border-gray-300 rounded bg-gray-100"
              />
            </div>

            <div>
              <label
                htmlFor="note_start"
                className="block text-sm font-semibold mb-1"
              >
                {t("startTask.noteLabel")}
              </label>
              <textarea
                id="note_start"
                value={startNote}
                onChange={(e) => setStartNote(e.target.value)}
                onBlur={handleDialogTextFieldInteractionEnd}
                className="w-full px-3 py-2 border border-gray-300 rounded focus:outline-none focus:border-blue-500"
                rows={3}
                placeholder={t("startTask.notePlaceholder")}
              />
            </div>
          </div>

          <div className="flex gap-2 mt-6">
            <button
              onClick={() => {
                setShowStartDialog(false);
                setRecordDuration("");
              }}
              onTouchEnd={(event) =>
                handleDialogButtonTouchEnd(event, () => {
                  setShowStartDialog(false);
                  setRecordDuration("");
                })
              }
              className="flex-1 px-4 py-2 border border-gray-300 rounded hover:bg-gray-50"
            >
              {t("startTask.cancelBtn")}
            </button>
            <button
              onClick={handleRecordOnly}
              onTouchEnd={(event) =>
                handleDialogButtonTouchEnd(event, () => {
                  void handleRecordOnly();
                })
              }
              className="flex-1 px-4 py-2 border border-indigo-300 text-indigo-700 rounded hover:bg-indigo-50"
            >
              {t("startTask.logOnlyBtn")}
            </button>
            <button
              onClick={handleConfirmStart}
              onTouchEnd={(event) =>
                handleDialogButtonTouchEnd(event, () => {
                  void handleConfirmStart();
                })
              }
              className="flex-1 px-4 py-2 bg-green-500 text-white rounded hover:bg-green-600"
            >
              {t("startTask.confirmBtn")}
            </button>
          </div>
        </div>
      </BaseDialog>

      <BaseDialog
        isOpen={showRecordDialog && !!!globalDialogConfig}
        onClose={() => setShowRecordDialog(false)}
      >
        <div className="bg-white rounded-lg shadow-lg p-6">
          <div className="flex items-center mb-4">
            <span className="text-indigo-500 text-2xl mr-2">📝</span>
            <h2 className="text-lg font-bold">{t("recordOnly.title")}</h2>
          </div>

          <div className="space-y-4">
            <div>
              <label className="block text-sm font-semibold mb-1">
                {t("recordOnly.task")}
              </label>
              <div className="w-full px-3 py-2 border border-gray-300 rounded bg-gray-100 text-sm">
                {editingCandidate || "-"}
                {editingCandidate
                  ? ` - ${rows.find((r) => r.taskId === editingCandidate)?.title || ""}`
                  : ""}
              </div>
            </div>

            <div>
              <label
                htmlFor="duration_record_only"
                className="block text-sm font-semibold mb-1"
              >
                {t("recordOnly.durationLabel")}
              </label>
              <input
                type="number"
                id="duration_record_only"
                value={recordDuration}
                min={0}
                max={MAX_RECORD_DURATION_MINUTES}
                step={1}
                onChange={(e) => setRecordDuration(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded focus:outline-none focus:border-indigo-500"
                placeholder={`例如 25（上限 ${MAX_RECORD_DURATION_MINUTES}）`}
              />
            </div>

            <div>
              <label
                htmlFor="note_record_only"
                className="block text-sm font-semibold mb-1"
              >
                {t("recordOnly.noteLabel")}
              </label>
              <textarea
                id="note_record_only"
                value={startNote}
                onChange={(e) => setStartNote(e.target.value)}
                onBlur={handleDialogTextFieldInteractionEnd}
                className="w-full px-3 py-2 border border-gray-300 rounded focus:outline-none focus:border-indigo-500"
                rows={3}
                placeholder="可輸入事件備註；仍可相容 JSON（如有舊習慣）。"
              />
            </div>
          </div>

          <div className="flex gap-2 mt-6">
            <button
              onClick={handleCancelRecordDialog}
              onTouchEnd={(event) =>
                handleDialogButtonTouchEnd(event, handleCancelRecordDialog)
              }
              className="flex-1 px-4 py-2 border border-gray-300 rounded hover:bg-gray-50"
            >
              {t("recordOnly.backBtn")}
            </button>
            <button
              onClick={handleConfirmRecordOnly}
              onTouchEnd={(event) =>
                handleDialogButtonTouchEnd(event, () => {
                  void handleConfirmRecordOnly();
                })
              }
              className="flex-1 px-4 py-2 bg-indigo-600 text-white rounded hover:bg-indigo-700"
            >
              {t("recordOnly.confirmBtn")}
            </button>
          </div>
        </div>
      </BaseDialog>

      <TableHelpDialog
        isOpen={showHelp}
        title="Candidates 使用說明"
        markdown={selectionCacheHelpContent}
        onClose={() => setShowHelp(false)}
      />

      <InterruptConfirmDialog
        isOpen={showInterruptConfirmDialog}
        onClose={() => setShowInterruptConfirmDialog(false)}
        onImmediateInterrupt={handleInterrupt}
        onTaskSearch={handleOpenTaskSearch}
      />

      <TaskSearchDialog />
    </div>
  );
}
