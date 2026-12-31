import { useState } from "react";
import type { HealthEpisode } from "../../db/schema";
import { useAppStore } from "../../store/appStore";
import {
  createHealthInboxItem,
  createHealthTask,
  type HealthTaskTarget,
} from "../../utils/healthTask";
import { interruptTask } from "../../utils/taskFlow";
import { notifies } from "../../utils/notification";
import { BaseDialog } from "../tables/BaseDialog";

export function EpisodeTaskAction({ episode }: { episode: HealthEpisode }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="mt-2 w-full rounded-xl border border-blue-200 px-3 py-3 text-sm font-semibold text-blue-700"
      >
        建立相關待辦
      </button>
      {open && <EpisodeTaskDialog episode={episode} onClose={() => setOpen(false)} />}
    </>
  );
}

function EpisodeTaskDialog({
  episode,
  onClose,
}: {
  episode: HealthEpisode;
  onClose: () => void;
}) {
  const [title, setTitle] = useState(`追蹤${episode.name}`);
  const [target, setTarget] = useState<HealthTaskTarget | "Inbox">("Inbox");
  const [interrupt, setInterrupt] = useState(false);
  const [saving, setSaving] = useState(false);
  const [created, setCreated] = useState(false);
  const [error, setError] = useState("");
  const runningTask = useAppStore((state) => state.runningTask);

  const submit = async () => {
    setSaving(true);
    setError("");
    try {
      if (target === "Inbox") {
        await createHealthInboxItem(episode.id, title);
        useAppStore.getState().showGlobalToast({
          message: "已加入 Inbox",
          duration: 4000,
        });
        onClose();
        return;
      }
      const task = await createHealthTask(episode.id, title, target);
      setCreated(true);
      if (interrupt) {
        try {
          const result = await interruptTask("", task);
          await useAppStore.getState().loadRunningTask();
          if (result.status !== "success") {
            setError(`待辦已建立，但切換失敗：${result.message}`);
            return;
          }
          notifies.taskStarted(task.title ?? task.taskId, useAppStore.getState().locale, 30);
        } catch (reason) {
          await useAppStore.getState().loadRunningTask();
          setError(`待辦已建立，但切換失敗：${reason instanceof Error ? reason.message : String(reason)}`);
          return;
        }
      }
      useAppStore.getState().showGlobalToast({
        message: interrupt ? "已建立並開始待辦" : "已建立待辦",
        duration: 4000,
      });
      onClose();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : String(reason));
    } finally {
      setSaving(false);
    }
  };

  return (
    <BaseDialog isOpen onClose={() => { if (!saving) onClose(); }}>
      <form
        className="max-h-[90vh] space-y-4 overflow-y-auto p-5"
        onSubmit={(event) => {
          event.preventDefault();
          if (!saving && !created) void submit();
        }}
      >
        <h2 className="text-lg font-semibold">建立相關待辦</h2>
        <p className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-800">
          待辦名稱和連結可能依同步設定上傳，請確認是否包含敏感資訊。
          健康紀錄僅存在本機，連結只能在有該筆紀錄的裝置開啟。
        </p>
        <label className="block text-sm">
          待辦名稱
          <input
            autoFocus
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            className="mt-1 block w-full rounded-lg border border-gray-300 px-3 py-2"
          />
        </label>
        <label className="block text-sm">
          加入到
          <select
            value={target}
            onChange={(event) => {
              const value = event.target.value;
              if (value === "Inbox" || value === "Task_Pool" || value === "Micro_Tasks") {
                setTarget(value);
                if (value === "Inbox") setInterrupt(false);
              } else {
                setError("不支援的目標");
              }
            }}
            className="mt-1 block w-full rounded-lg border border-gray-300 px-3 py-2"
          >
            <option value="Inbox">Inbox</option>
            <option value="Task_Pool">Task Pool</option>
            <option value="Micro_Tasks">Micro Tasks</option>
          </select>
        </label>
        {target === "Inbox" ? (
          <p className="text-xs text-gray-500">先記下想法，之後可在 Inbox 移動到其他分類。</p>
        ) : (
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={interrupt} onChange={(event) => setInterrupt(event.target.checked)} />
            建立後立即中斷並開始此待辦
          </label>
        )}
        {target !== "Inbox" && interrupt && runningTask && (
          <p className="text-xs text-amber-700">目前執行中的「{runningTask.title || runningTask.taskId}」會被中斷。</p>
        )}
        {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
        <div className="flex gap-2">
          <button type="button" disabled={saving} onClick={onClose} className="flex-1 rounded-xl border px-4 py-3 text-sm">
            {created ? "關閉" : "取消"}
          </button>
          {!created && (
            <button type="submit" disabled={saving || !title.trim()} className="flex-1 rounded-xl bg-blue-600 px-4 py-3 text-sm font-semibold text-white disabled:opacity-50">
              {saving ? "建立中…" : target === "Inbox" ? "加入 Inbox" : "建立待辦"}
            </button>
          )}
        </div>
      </form>
    </BaseDialog>
  );
}
