import { useEffect, useState } from "react";
import { useT } from "../../../i18n";
import { BaseDialog } from "../BaseDialog";
import "./StopWarningDialog.css";
import { handleDialogTextFieldInteractionEnd } from "../../../utils/dialogInteractionUtils";

interface StopWarningDialogProps {
  isOpen: boolean;
  taskTitle: string;
  goal: string;
  note: string;
  noteEditable: boolean;
  loading: boolean;
  saving: boolean;
  error?: string;
  onClose: () => void;
  onSave: (goal: string, note: string) => Promise<boolean>;
  onContinue: (goal: string, note: string) => Promise<boolean>;
}

type EditableField = "goal" | "note";

interface ReminderCardProps {
  field: EditableField;
  label: string;
  value: string;
  placeholder: string;
  editLabel: string;
  editing: boolean;
  editable: boolean;
  onEdit: () => void;
  onChange: (value: string) => void;
  onDone: () => void;
  delayClass: string;
}

function ReminderCard({
  field,
  label,
  value,
  placeholder,
  editLabel,
  editing,
  editable,
  onEdit,
  onChange,
  onDone,
  delayClass,
}: ReminderCardProps) {
  const textId = `stop_warning_${field}`;

  return (
    <section
      className={`stop-warning-card stop-warning-reveal ${delayClass}`}
    >
      <div className="mb-2 flex items-center gap-2">
        <h3 className="text-sm font-semibold text-gray-800">{label}</h3>
        {editable && !editing && (
          <button
            type="button"
            aria-label={`${editLabel}: ${label}`}
            title={editLabel}
            onClick={onEdit}
            className="ml-auto rounded-full px-2 py-1 text-sm hover:bg-amber-100"
          >
            🖋️
          </button>
        )}
      </div>

      {editing ? (
        <div>
          <label htmlFor={textId} className="sr-only">
            {label}
          </label>
          <textarea
            id={textId}
            autoFocus
            value={value}
            onChange={(event) => onChange(event.target.value)}
            onBlur={handleDialogTextFieldInteractionEnd}
            className="w-full rounded border border-amber-300 bg-white px-3 py-2 leading-relaxed focus:border-amber-500 focus:outline-none"
            rows={field === "goal" ? 4 : 3}
            placeholder={placeholder}
          />
          <div className="mt-2 flex justify-end">
            <button
              type="button"
              onClick={onDone}
              className="rounded border border-gray-300 px-3 py-1.5 text-sm hover:bg-gray-50"
            >
              ✓
            </button>
          </div>
        </div>
      ) : (
        <p
          className={`whitespace-pre-wrap text-sm leading-relaxed ${
            value.trim() ? "text-gray-700" : "italic text-gray-500"
          }`}
        >
          {value.trim() || placeholder}
        </p>
      )}
    </section>
  );
}

export function StopWarningDialog({
  isOpen,
  taskTitle,
  goal,
  note,
  noteEditable,
  loading,
  saving,
  error,
  onClose,
  onSave,
  onContinue,
}: StopWarningDialogProps) {
  const t = useT();
  const [goalDraft, setGoalDraft] = useState(goal);
  const [noteDraft, setNoteDraft] = useState(note);
  const [editing, setEditing] = useState<EditableField | null>(null);
  const [actionsReady, setActionsReady] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    setGoalDraft(goal);
    setNoteDraft(note);
    setEditing(null);
    setActionsReady(false);
  }, [goal, isOpen, note]);

  useEffect(() => {
    if (!isOpen || loading) return;
    const reducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    const timer = window.setTimeout(
      () => setActionsReady(true),
      reducedMotion ? 0 : 700,
    );
    return () => window.clearTimeout(timer);
  }, [isOpen, loading, goal, note]);

  const busy = loading || saving;
  const canAct = !busy && actionsReady;

  const handleClose = () => {
    if (canAct) onClose();
  };

  return (
    <BaseDialog isOpen={isOpen} onClose={handleClose}>
      <div className="rounded-xl bg-white p-6 shadow-lg">
        <div className="stop-warning-reveal">
          <div className="mb-4 flex items-center">
            <span className="mr-2 text-2xl text-red-600">⛔</span>
            <h2 className="text-lg font-bold text-gray-900">
              {t("stopWarning.title")}
            </h2>
          </div>
          <p className="mb-5 text-sm text-gray-600">
            {t("stopWarning.description", { task: taskTitle })}
          </p>
        </div>

        {loading ? (
          <div className="py-8 text-center text-sm text-gray-500">
            {t("stopWarning.loading")}
          </div>
        ) : (
          <>
            <div className="space-y-3">
              <ReminderCard
                field="goal"
                label={t("stopWarning.goalLabel")}
                value={goalDraft}
                placeholder={t("stopWarning.goalEmpty")}
                editLabel={t("stopWarning.editBtn")}
                editing={editing === "goal"}
                editable
                onEdit={() => setEditing("goal")}
                onChange={setGoalDraft}
                onDone={() => setEditing(null)}
                delayClass="stop-warning-delay-1"
              />
              <ReminderCard
                field="note"
                label={t("stopWarning.noteLabel")}
                value={noteDraft}
                placeholder={
                  noteEditable
                    ? t("stopWarning.noteEmpty")
                    : t("stopWarning.noteUnavailable")
                }
                editLabel={t("stopWarning.editBtn")}
                editing={editing === "note"}
                editable={noteEditable}
                onEdit={() => setEditing("note")}
                onChange={setNoteDraft}
                onDone={() => setEditing(null)}
                delayClass="stop-warning-delay-2"
              />
            </div>

            {error && <p className="mt-3 text-sm text-red-600">{error}</p>}

            <div className="stop-warning-actions stop-warning-reveal mt-6 flex flex-wrap gap-2">
              <button
                type="button"
                disabled={!canAct}
                onClick={onClose}
                className="flex-1 rounded border border-gray-300 px-4 py-2 hover:bg-gray-50 disabled:opacity-50"
              >
                {t("stopWarning.cancelBtn")}
              </button>
              <button
                type="button"
                disabled={!canAct}
                onClick={() => void onSave(goalDraft, noteDraft)}
                className="flex-1 rounded bg-amber-600 px-4 py-2 text-white hover:bg-amber-700 disabled:opacity-50"
              >
                {t("stopWarning.saveBtn")}
              </button>
              <button
                type="button"
                disabled={!canAct}
                onClick={() => void onContinue(goalDraft, noteDraft)}
                className="w-full rounded border border-red-200 px-4 py-2 text-red-700 hover:bg-red-50 disabled:opacity-50"
              >
                {t("stopWarning.continueBtn")}
              </button>
            </div>
          </>
        )}
      </div>
    </BaseDialog>
  );
}
