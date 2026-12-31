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
import { useHealthText } from "./healthText";

export function EpisodeTaskAction({ episode }: { episode: HealthEpisode }) {
  const t = useHealthText();
  const [open, setOpen] = useState(false);
  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="mt-2 w-full rounded-xl border border-blue-200 px-3 py-3 text-sm font-semibold text-blue-700"
      >
        {t("relatedTask")}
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
  const t = useHealthText();
  const [title, setTitle] = useState(() => t("followUp", { name: episode.name }));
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
          message: t("addedInbox"),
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
            setError(t("switchFailed", { error: result.message }));
            return;
          }
          notifies.taskStarted(task.title ?? task.taskId, useAppStore.getState().locale, 30);
        } catch (reason) {
          await useAppStore.getState().loadRunningTask();
          setError(t("switchFailed", { error: reason instanceof Error ? reason.message : String(reason) }));
          return;
        }
      }
      useAppStore.getState().showGlobalToast({
        message: interrupt ? t("taskStarted") : t("taskCreated"),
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
        <h2 className="text-lg font-semibold">{t("relatedTask")}</h2>
        <p className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-800">
          {t("taskWarning")}
        </p>
        <label className="block text-sm">
          {t("taskName")}
          <input
            autoFocus
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            className="mt-1 block w-full rounded-lg border border-gray-300 px-3 py-2"
          />
        </label>
        <label className="block text-sm">
          {t("addTo")}
          <select
            value={target}
            onChange={(event) => {
              const value = event.target.value;
              if (value === "Inbox" || value === "Task_Pool" || value === "Micro_Tasks") {
                setTarget(value);
                if (value === "Inbox") setInterrupt(false);
              } else {
                setError(t("unsupported"));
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
          <p className="text-xs text-gray-500">{t("inboxHelp")}</p>
        ) : (
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={interrupt} onChange={(event) => setInterrupt(event.target.checked)} />
            {t("interrupt")}
          </label>
        )}
        {target !== "Inbox" && interrupt && runningTask && (
          <p className="text-xs text-amber-700">{t("runningWarning", { name: runningTask.title || runningTask.taskId })}</p>
        )}
        {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
        <div className="flex gap-2">
          <button type="button" disabled={saving} onClick={onClose} className="flex-1 rounded-xl border px-4 py-3 text-sm">
            {created ? t("close") : t("cancel")}
          </button>
          {!created && (
            <button type="submit" disabled={saving || !title.trim()} className="flex-1 rounded-xl bg-blue-600 px-4 py-3 text-sm font-semibold text-white disabled:opacity-50">
              {saving ? t("creating") : target === "Inbox" ? t("addInbox") : t("createTask")}
            </button>
          )}
        </div>
      </form>
    </BaseDialog>
  );
}
