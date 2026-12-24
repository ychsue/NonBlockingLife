import { useMemo, useState, useEffect } from "react";
import {
  createColumnHelper,
  flexRender,
  getCoreRowModel,
  useReactTable,
} from "@tanstack/react-table";
import { applyChange, db } from "../../db/index";
import type { TaskPoolItem, SelectionCacheItem } from "../../db/schema";
import Utils from "../../../../gas/src/Utils";
import {
  formatToDateTimeLocal,
  parseFromDateTimeLocal,
} from "../../utils/timeUtils";
import { useResponsiveTable } from "../../hooks/useResponsiveTable";
import { useAppStore } from "../../store/appStore";
import { useT } from "../../i18n";
import { TableCard } from "../TableCard";
import { EditDialog, type FieldType } from "../EditDialog";
import { TableHelpDialog } from "../TableHelpDialog";
import { useSearchFilter, useHideDone } from "../../hooks/useSearchFilter";
import { interruptTask } from "../../utils/taskFlow";
import { shouldOpenRowEdit } from "./rowEditUtils";
import { notifies } from "../../utils/notification";
import { useMarkdown } from "../../hooks/useMarkdown";
import { ExternalA } from "../ExternalA";

const DEV_CLIENT_ID = "dev-client";
const columnHelper = createColumnHelper<TaskPoolItem>();

function createNewTaskPoolRow(
  taskId?: string,
  title?: string,
  note?: string,
  url?: string,
  dailyLimitMins?: number,
): TaskPoolItem {
  const id = taskId ?? Utils.generateId("T");
  return {
    taskId: id,
    title: title ?? "",
    status: "PENDING",
    focusTime: undefined,
    project: "",
    spentTodayMins: 0,
    dailyLimitMins: dailyLimitMins ?? 60,
    priority: 0,
    lastRunDate: undefined,
    totalSpentMins: 0,
    note: note ?? "",
    url: url ?? "",
  };
}

export function TaskPoolTable() {
  const t = useT();
  const locale = useAppStore((state) => state.locale);
  const { content: taskPoolHelpContent } = useMarkdown("task_pool", locale);

  const [rows, setRows] = useState<TaskPoolItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [showHelp, setShowHelp] = useState(false);
  const [columnVisibility, setColumnVisibility] = useState<
    Record<string, boolean>
  >({
    taskId: false,
  });

  const [createdNewRowId, setCreatedNewRowId] = useState("");

  const { isMobile } = useResponsiveTable();
  const [editingItem, setEditingItem] = useState<TaskPoolItem | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [isOrMode, setIsOrMode] = useState(true);
  const [hideDone, setHideDone] = useState(false);
  const currentSheet = useAppStore((state) => state.currentSheet);
  const pendingEditIntent = useAppStore((state) => state.pendingEditIntent);
  const clearPendingEditIntent = useAppStore(
    (state) => state.clearPendingEditIntent,
  );
  const runningTask = useAppStore((state) => state.runningTask);
  const loadRunningTask = useAppStore((state) => state.loadRunningTask);
  const text = {
    subtitle: t("table.taskPool.subtitle"),
    help: t("table.help"),
    searchPlaceholder: t("table.taskPool.searchPlaceholder"),
    hideDone: t("table.taskPool.hideDone"),
    open: t("table.open"),
    loading: t("table.loading"),
    editTitle: t("table.taskPool.editTitle"),
    titlePlaceholder: t("table.taskPool.titlePlaceholder"),
    helpTitle: t("table.taskPool.helpTitle"),
  };

  // 初始載入（不自動更新）
  useEffect(() => {
    let active = true;
    db.task_pool
      .toArray()
      .then(async (data) => {
        if (!active) return;

        // 如果 task_pool 為空，自動添加五個預設任務
        if (data.length === 0) {
          const defaultTasks: TaskPoolItem[] = [
            createNewTaskPoolRow("T0", "Free(Idle)", "", "None"),
            createNewTaskPoolRow(
              "Ta",
              "Superconductor-like Society",
              "",
              "https://ychsue.github.io/superconductorlike_society",
            ),
            createNewTaskPoolRow(
              "Tb",
              t("table.taskPool.defaultTask1"),
              "",
              "None",
              10,
            ),
            createNewTaskPoolRow(
              "Tc",
              t("table.taskPool.defaultTask2"),
              "",
              "None",
              30,
            ),
            createNewTaskPoolRow(
              "Td",
              t("table.taskPool.defaultTask3"),
              "",
              "None",
              10,
            ),
          ];

          // 批量添加到資料庫
          for (const task of defaultTasks) {
            await applyChange({
              table: "task_pool",
              recordId: task.taskId,
              op: "add",
              patch: task as unknown as Record<string, unknown>,
              clientId: DEV_CLIENT_ID,
            }).catch((err) =>
              console.error("Failed to add default task:", err),
            );
          }

          data = defaultTasks;
        }

        if (active) {
          // taskId 降序排列（新的在前面）
          const sorted = data.sort((a, b) => b.taskId.localeCompare(a.taskId));
          setRows(sorted);
          setLoading(false);
        }
      })
      .catch((err) => {
        console.error("Failed to load task pool:", err);
        if (active) {
          setRows([]);
          setLoading(false);
        }
      });

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!pendingEditIntent || pendingEditIntent.sheet !== "task_pool") return;
    if (currentSheet !== "task_pool") return;

    const targetRow = rows.find(
      (row) => row.taskId === pendingEditIntent.taskId,
    );
    if (!targetRow) return;

    setEditingItem(targetRow);
    setSearchQuery(targetRow.title || "");
    clearPendingEditIntent();
  }, [rows, pendingEditIntent, currentSheet, clearPendingEditIntent]);

  const updateLocalRow = (taskId: string, patch: Partial<TaskPoolItem>) => {
    setRows((prev) =>
      prev.map((row) => (row.taskId === taskId ? { ...row, ...patch } : row)),
    );
  };

  const saveUpdate = async (taskId: string, patch: Partial<TaskPoolItem>) => {
    await applyChange({
      table: "task_pool",
      recordId: taskId,
      op: "update",
      patch: patch as Record<string, unknown>,
      clientId: DEV_CLIENT_ID,
    }).catch((err) => console.error("Failed to save update:", err));
  };

  const addRow = async () => {
    const newRow = createNewTaskPoolRow();
    setRows((prev) => [newRow, ...prev]);

    await applyChange({
      table: "task_pool",
      recordId: newRow.taskId,
      op: "add",
      patch: newRow as unknown as Record<string, unknown>,
      clientId: DEV_CLIENT_ID,
    }).catch((err) => console.error("Failed to add row:", err));

    setEditingItem(newRow);
    setCreatedNewRowId(newRow.taskId);
  };

  const deleteRow = async (taskId: string) => {
    setRows((prev) => prev.filter((row) => row.taskId !== taskId));

    await applyChange({
      table: "task_pool",
      recordId: taskId,
      op: "delete",
      patch: {} as Record<string, unknown>,
      clientId: DEV_CLIENT_ID,
    }).catch((err) => console.error("Failed to delete row:", err));
  };

  const toSelectionCandidate = (item: TaskPoolItem): SelectionCacheItem => ({
    taskId: item.taskId,
    title: item.title,
    source: "Task_Pool",
    status: item.status,
    url: item.url,
    deadline: item.deadline,
  });

  const handleInterruptOrStart = async (item: TaskPoolItem) => {
    const result = await interruptTask("", toSelectionCandidate(item));
    if (result.status !== "success") {
      console.error(
        "Failed to interrupt/start from task pool:",
        result.message,
      );
      return;
    }
    notifies.taskStarted(
      item.title ?? item.taskId ?? "",
      locale,
      item.focusTime ?? 30,
    );
    await loadRunningTask();
  };

  const handleEditSave = async (data: Record<string, any>) => {
    if (!editingItem) return;

    const patch = {
      title: data.title,
      status: data.status,
      focusTime:
        data.focusTime === "" || data.focusTime == null
          ? undefined
          : parseInt(data.focusTime) || 0,
      project: data.project,
      priority: parseInt(data.priority) || 0,
      dailyLimitMins: parseInt(data.dailyLimitMins) || 0,
      spentTodayMins: parseInt(data.spentTodayMins) || 0,
      lastRunDate: data.lastRunDate
        ? parseFromDateTimeLocal(data.lastRunDate)
        : undefined,
      note: data.note,
      url: data.url,
      deadline: data.deadline
        ? parseFromDateTimeLocal(data.deadline)
        : undefined,
    };

    // 立刻更新本地状态
    updateLocalRow(editingItem.taskId, patch);
    // 再异步保存到数据库
    await saveUpdate(editingItem.taskId, patch);
    setEditingItem(null);
  };

  const handleCloseEditDialog = (isSaved?: boolean) => {
    if (isSaved) {
      setEditingItem(null);
      setCreatedNewRowId("");
    } else {
      // 如果是新建的行，且未保存，則刪除該行
      if (createdNewRowId) {
        deleteRow(createdNewRowId);
        setCreatedNewRowId("");
      }
      setEditingItem(null);
    }
  };

  const columns = useMemo(
    () => [
      columnHelper.accessor("taskId", {
        header: t("table.taskPool.col.taskId"),
        cell: (info) => (
          <span className="text-xs text-gray-500">{info.getValue()}</span>
        ),
      }),
      columnHelper.accessor("title", {
        header: t("table.taskPool.col.title"),
        cell: (info) => {
          const taskId = info.row.original.taskId;
          const value = info.getValue() ?? "";

          return (
            <input
              className="w-full px-2 py-1 border rounded focus:outline-none focus:border-blue-500 min-w-3xs"
              value={value}
              placeholder={t("table.url.placeholder")}
              onChange={(event) =>
                updateLocalRow(taskId, { title: event.target.value })
              }
              onBlur={(event) =>
                saveUpdate(taskId, { title: event.target.value })
              }
            />
          );
        },
      }),
      columnHelper.accessor("status", {
        header: t("table.taskPool.col.status"),
        cell: (info) => {
          const taskId = info.row.original.taskId;
          const value = info.getValue() ?? "";

          return (
            <select
              className="w-full px-2 py-1 border rounded focus:outline-none focus:border-blue-500 min-w-28"
              value={value}
              onChange={(event) =>
                updateLocalRow(taskId, { status: event.target.value })
              }
              onBlur={(event) =>
                saveUpdate(taskId, { status: event.target.value })
              }
            >
              <option value="PENDING">PENDING</option>
              <option value="DOING">DOING</option>
              <option value="DONE">DONE</option>
              <option value="INTERRUPTED">INTERRUPTED</option>
            </select>
          );
        },
      }),
      columnHelper.accessor("focusTime", {
        header: t("table.taskPool.col.focusTime"),
        cell: (info) => {
          const taskId = info.row.original.taskId;
          const value = info.getValue();

          return (
            <input
              className="w-24 px-2 py-1 border rounded focus:outline-none focus:border-blue-500"
              type="number"
              min={0}
              value={value ?? ""}
              placeholder="mins"
              onChange={(event) => {
                const raw = event.target.value;
                updateLocalRow(taskId, {
                  focusTime: raw === "" ? undefined : parseInt(raw) || 0,
                });
              }}
              onBlur={(event) => {
                const raw = event.target.value;
                saveUpdate(taskId, {
                  focusTime: raw === "" ? undefined : parseInt(raw) || 0,
                });
              }}
            />
          );
        },
      }),
      columnHelper.accessor("project", {
        header: t("table.taskPool.col.project"),
        cell: (info) => {
          const taskId = info.row.original.taskId;
          const value = info.getValue() ?? "";

          return (
            <input
              className="w-full min-w-20 px-2 py-1 border rounded focus:outline-none focus:border-blue-500 text-xs"
              value={value}
              onChange={(event) =>
                updateLocalRow(taskId, { project: event.target.value })
              }
              onBlur={(event) =>
                saveUpdate(taskId, { project: event.target.value })
              }
            />
          );
        },
      }),
      columnHelper.accessor("priority", {
        header: t("table.taskPool.col.priority"),
        cell: (info) => {
          const taskId = info.row.original.taskId;
          const value = info.getValue() ?? 0;

          return (
            <input
              className="w-20 px-2 py-1 border rounded focus:outline-none focus:border-blue-500"
              type="number"
              value={value}
              onChange={(event) =>
                updateLocalRow(taskId, {
                  priority: parseInt(event.target.value) || 0,
                })
              }
              onBlur={(event) =>
                saveUpdate(taskId, {
                  priority: parseInt(event.target.value) || 0,
                })
              }
            />
          );
        },
      }),
      columnHelper.accessor("dailyLimitMins", {
        header: t("table.taskPool.col.dailyLimit"),
        cell: (info) => {
          const taskId = info.row.original.taskId;
          const value = info.getValue() ?? 0;

          return (
            <input
              className="w-20 px-2 py-1 border rounded focus:outline-none focus:border-blue-500"
              type="number"
              value={value}
              placeholder="mins"
              onChange={(event) =>
                updateLocalRow(taskId, {
                  dailyLimitMins: parseInt(event.target.value) || 0,
                })
              }
              onBlur={(event) =>
                saveUpdate(taskId, {
                  dailyLimitMins: parseInt(event.target.value) || 0,
                })
              }
            />
          );
        },
      }),
      columnHelper.accessor("spentTodayMins", {
        header: t("table.taskPool.col.spentToday"),
        cell: (info) => {
          const taskId = info.row.original.taskId;
          const value = info.getValue() ?? 0;

          return (
            <input
              className="w-20 px-2 py-1 border rounded focus:outline-none focus:border-blue-500"
              type="number"
              value={value}
              placeholder="mins"
              onChange={(event) =>
                updateLocalRow(taskId, {
                  spentTodayMins: parseInt(event.target.value) || 0,
                })
              }
              onBlur={(event) =>
                saveUpdate(taskId, {
                  spentTodayMins: parseInt(event.target.value) || 0,
                })
              }
            />
          );
        },
      }),
      columnHelper.accessor("lastRunDate", {
        header: t("table.taskPool.col.lastRun"),
        cell: (info) => {
          const taskId = info.row.original.taskId;
          const rawValue = info.getValue();
          const value = formatToDateTimeLocal(rawValue);

          return (
            <input
              className="w-full px-2 py-1 border rounded focus:outline-none focus:border-blue-500 text-xs"
              type="datetime-local"
              value={value}
              onChange={(event) => {
                const nextValue = parseFromDateTimeLocal(event.target.value);
                updateLocalRow(taskId, { lastRunDate: nextValue });
              }}
              onBlur={(event) => {
                const nextValue = parseFromDateTimeLocal(event.target.value);
                saveUpdate(taskId, { lastRunDate: nextValue });
              }}
            />
          );
        },
      }),
      columnHelper.accessor("note", {
        header: t("table.taskPool.col.note"),
        cell: (info) => {
          const taskId = info.row.original.taskId;
          const value = info.getValue() ?? "";

          return (
            <input
              className="w-full min-w-40 px-2 py-1 border rounded focus:outline-none focus:border-blue-500"
              value={value}
              onChange={(event) =>
                updateLocalRow(taskId, { note: event.target.value })
              }
              onBlur={(event) =>
                saveUpdate(taskId, { note: event.target.value })
              }
            />
          );
        },
      }),
      columnHelper.accessor("url", {
        header: t("table.taskPool.col.url"),
        cell: (info) => {
          const taskId = info.row.original.taskId;
          const value = info.getValue() ?? "";
          const hasValidUrl = value && value !== "None" && value !== "";

          return (
            <div className="flex items-center gap-2">
              <textarea
                className="flex-1 resize-y px-2 py-1 border rounded focus:outline-none focus:border-blue-500 text-xs"
                rows={2}
                value={value}
                onChange={(event) =>
                  updateLocalRow(taskId, { url: event.target.value })
                }
                onBlur={(event) =>
                  saveUpdate(taskId, { url: event.target.value })
                }
              />
              {hasValidUrl && (
                <ExternalA
                  href={value}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-2 py-1 text-xs bg-blue-500 text-white rounded hover:bg-blue-600 whitespace-nowrap"
                >
                  {text.open}
                </ExternalA>
              )}
            </div>
          );
        },
      }),
      columnHelper.accessor("deadline", {
        header: t("table.taskPool.col.deadline"),
        cell: (info) => {
          const taskId = info.row.original.taskId;
          const rawValue = info.getValue();
          const value = rawValue ? formatToDateTimeLocal(rawValue) : "";

          return (
            <input
              className="w-full px-2 py-1 border rounded focus:outline-none focus:border-blue-500 text-xs"
              type="datetime-local"
              value={value}
              onChange={(event) => {
                const nextValue = parseFromDateTimeLocal(event.target.value);
                updateLocalRow(taskId, { deadline: nextValue });
              }}
              onBlur={(event) => {
                const nextValue = event.target.value
                  ? parseFromDateTimeLocal(event.target.value)
                  : undefined;
                saveUpdate(taskId, { deadline: nextValue });
              }}
            />
          );
        },
      }),
      columnHelper.display({
        id: "actions",
        header: t("table.taskPool.col.actions"),
        cell: (info) => (
          <div className="flex items-center gap-2">
            <button
              onClick={() => handleInterruptOrStart(info.row.original)}
              className="px-2 py-1 text-xs bg-amber-500 text-white rounded hover:bg-amber-600 whitespace-nowrap"
            >
              {runningTask ? t("table.quickSwitch") : t("table.quickStart")}
            </button>
            <button
              onClick={() => deleteRow(info.row.original.taskId)}
              className="px-2 py-1 text-sm bg-red-500 text-white rounded hover:bg-red-600"
            >
              {t("table.taskPool.col.delete")}
            </button>
          </div>
        ),
      }),
    ],
    [t, runningTask],
  );

  const searchFiltered = useSearchFilter(
    rows,
    { query: searchQuery, isOrMode },
    ["title", "note", "url", "project"] as (keyof TaskPoolItem)[],
  );
  const filteredRows = useHideDone(searchFiltered, hideDone);

  // 隱藏 taskId 欄位（但保留在資料中，方便識別和操作）
  const table = useReactTable({
    data: filteredRows,
    columns,
    getCoreRowModel: getCoreRowModel(),
    state: {
      columnVisibility,
    },
    onColumnVisibilityChange: setColumnVisibility,
  });

  return (
    <div className="p-4">
      <div className="flex justify-between items-center mb-4">
        <div>
          <h2 className="text-xl font-bold">Task Pool</h2>
          <p className="text-sm text-gray-600">{text.subtitle}</p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => setShowHelp(true)}
            className="px-3 py-2 border border-gray-300 rounded hover:bg-gray-100"
          >
            {text.help}
          </button>
          <button
            onClick={addRow}
            className="px-4 py-2 bg-blue-500 text-white rounded hover:bg-blue-600"
          >
            {t("table.add")}
          </button>
        </div>
      </div>

      {/* 搜尋欄 */}
      <div className="mb-4 flex gap-2 flex-row flex-wrap">
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder={text.searchPlaceholder}
          className="flex-1 px-3 py-2 border rounded focus:outline-none focus:border-blue-500"
        />
        <button
          onClick={() => setIsOrMode(!isOrMode)}
          className={`px-3 py-2 rounded ${
            isOrMode
              ? "bg-blue-500 text-white hover:bg-blue-600"
              : "bg-gray-200 text-gray-700 hover:bg-gray-300"
          }`}
        >
          {isOrMode ? "OR" : "AND"}
        </button>
        <label className="flex items-center gap-1 px-3 py-2 border rounded cursor-pointer select-none text-sm text-gray-700 hover:bg-gray-50">
          <input
            type="checkbox"
            checked={hideDone}
            onChange={(e) => setHideDone(e.target.checked)}
            className="accent-blue-500"
          />
          {text.hideDone}
        </label>
      </div>

      {loading ? (
        <div className="text-center text-gray-500">{text.loading}</div>
      ) : rows.length === 0 ? (
        <div className="text-center text-gray-500">{t("table.noItemsYet")}</div>
      ) : filteredRows.length === 0 ? (
        <div className="text-center text-gray-500">
          {t("table.noMatchingItems")}
        </div>
      ) : isMobile ? (
        // 移動視圖 - 卡片
        <div className="grid grid-cols-1 gap-3">
          {filteredRows.map((item) => (
            <TableCard
              key={item.taskId}
              item={item}
              fields={[
                {
                  label: t("col.title"),
                  value: item.title || t("table.empty"),
                },
                { label: t("card.status"), value: item.status },
                {
                  label: t("card.focusTime"),
                  value:
                    item.focusTime == null
                      ? t("card.default30Mins")
                      : t("card.default30MinsUnit", { n: item.focusTime }),
                },
                { label: t("card.priority"), value: item.priority },
                {
                  label: t("card.dailyLimit"),
                  value: t("card.default30MinsUnit", {
                    n: item.dailyLimitMins ?? 0,
                  }),
                },
                {
                  label: t("card.spentToday"),
                  value: t("card.default30MinsUnit", {
                    n: item.spentTodayMins ?? 0,
                  }),
                },
              ]}
              onEdit={setEditingItem}
              onDelete={(item) => deleteRow(item.taskId)}
              quickAction={{
                label: runningTask
                  ? t("table.quickSwitch")
                  : t("table.quickStart"),
                onClick: handleInterruptOrStart,
              }}
            />
          ))}
        </div>
      ) : (
        // 桌面視圖 - 表格
        <div className="overflow-x-auto border rounded-lg">
          <table className="w-full text-sm">
            <thead className="bg-gray-100 border-b">
              {table.getHeaderGroups().map((headerGroup) => (
                <tr key={headerGroup.id}>
                  {headerGroup.headers.map((header) => (
                    <th
                      key={header.id}
                      className="px-4 py-2 text-left font-semibold"
                    >
                      {header.isPlaceholder
                        ? null
                        : flexRender(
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
                  role="button"
                  tabIndex={0}
                  key={row.id}
                  onClick={(event) => {
                    if (!shouldOpenRowEdit(event.target)) return;
                    setEditingItem(row.original);
                  }}
                  className="border-b hover:bg-gray-50 cursor-pointer touch-manipulation transition"
                >
                  {row.getVisibleCells().map((cell) => (
                    <td key={cell.id} className="px-4 py-2">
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

      <EditDialog
        isOpen={!!editingItem}
        title={text.editTitle}
        item={editingItem}
        fields={[
          {
            name: "title",
            label: t("table.taskPool.field.title"),
            type: "text" as FieldType,
            placeholder: text.titlePlaceholder,
          },
          {
            name: "status",
            label: t("table.taskPool.field.status"),
            type: "select" as FieldType,
            options: [
              { label: "Pending", value: "PENDING" },
              { label: "Doing", value: "DOING" },
              { label: "Done", value: "DONE" },
              { label: "Interrupted", value: "INTERRUPTED" },
            ],
          },
          {
            name: "project",
            label: t("table.taskPool.field.project"),
            type: "text" as FieldType,
          },
          {
            name: "focusTime",
            label: t("table.taskPool.field.focusTime"),
            type: "number" as FieldType,
          },
          {
            name: "priority",
            label: t("table.taskPool.field.priority"),
            type: "number" as FieldType,
          },
          {
            name: "dailyLimitMins",
            label: t("table.taskPool.field.dailyLimit"),
            type: "number" as FieldType,
          },
          {
            name: "spentTodayMins",
            label: t("table.taskPool.field.spentToday"),
            type: "number" as FieldType,
          },
          {
            name: "lastRunDate",
            label: t("table.taskPool.field.lastRun"),
            type: "datetime" as FieldType,
          },
          {
            name: "note",
            label: t("table.taskPool.field.note"),
            type: "text" as FieldType,
          },
          {
            name: "url",
            label: t("table.taskPool.field.url"),
            type: "text" as FieldType,
            placeholder: t("table.url.placeholder"),
            helpText: t("table.url.hint"),
          },
          {
            name: "deadline",
            label: t("table.taskPool.field.deadline"),
            type: "datetime" as FieldType,
          },
        ]}
        onSave={handleEditSave}
        onClose={handleCloseEditDialog}
      />

      <TableHelpDialog
        isOpen={showHelp}
        title={text.helpTitle}
        markdown={taskPoolHelpContent}
        onClose={() => setShowHelp(false)}
      />
    </div>
  );
}
