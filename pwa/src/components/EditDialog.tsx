import Flatpickr from "react-flatpickr";
import "flatpickr/dist/themes/material_blue.css";
import React, { useState, useEffect } from "react";
import { formatToDateTimeLocal } from "../utils/timeUtils";
import { useT } from "../i18n";
import {
  buildCronExpr,
  getCronParts,
  getPredictedNextRun,
  getUpcomingOccurrences,
} from "../utils/cronUtils";
import {
  handleDialogActionTouchEnd,
  handleDialogTextFieldInteractionEnd,
  resetDialogTextInteractionState,
} from "../utils/dialogInteractionUtils";
import _ from "lodash";
import { useProductTourContext } from "./tour/ProductTourContext";
import { getPreviewRuns } from "../utils/icsParser";
import { ProjectTreeSelector } from "./ProjectTreeSelector";
import { getDeviceType } from "../utils/shortcutUtils";
import { useAppStore } from "../store/appStore";

export type FieldType =
  | "text"
  | "number"
  | "datetime"
  | "select"
  | "cron"
  | "rrule"
  | "projectIds"
  | "checkbox";

interface DialogField {
  name: string;
  label: string;
  type: FieldType;
  value?: string | number | boolean;
  readOnly?: boolean;
  required?: boolean;
  options?: Array<{ label: string; value: string | number }>;
  placeholder?: string;
  min?: number;
  max?: number;
  helpText?: string;
}

interface EditDialogProps<T> {
  isOpen: boolean;
  title: string;
  item: T | null;
  fields: DialogField[];
  onSave: (data: Record<string, any>) => Promise<void>;
  onClose: (isSaved?: boolean) => void;
  footerLeft?: React.ReactNode;
  onChangeAll?: (data: Record<string, any>) => void;
}

export function EditDialog<T>({
  isOpen,
  title,
  item,
  fields,
  onSave,
  onClose,
  onChangeAll,
  footerLeft,
}: EditDialogProps<T>) {
  const t = useT();
  const [formData, setFormData] = useState<Record<string, any>>({});
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [openCronPreviewField, setOpenCronPreviewField] = useState<
    string | null
  >(null);
  const capabilitiesAndKind = useAppStore((state) => state.capabilitiesAndKind);
  //為了避免同樣的item來亂
  const [lastItem, setLastItem] = useState<T | null>(null);
  const [lastFields, setLastFields] = useState<DialogField[]>([]);

  const { activeStep, isRunning, nextStep } = useProductTourContext();

  const [projectIds, setProjectIds] = useState<string[]>([]);

  // 當 item 或 fields 改變時，更新 formData
  useEffect(() => {
    //比較 item 與 lastItem 是否相同，如果不同才更新 formData
    const isItemChanged = !_.isEqual(item, lastItem);
    const isFieldsChanged = !_.isEqual(fields, lastFields);
    if (isItemChanged || isFieldsChanged) {
      if (isItemChanged) setLastItem(item);
      if (isFieldsChanged) setLastFields(fields);
    } else {
      return;
    }
    if (item) {
      const initialData: Record<string, any> = {};
      fields.forEach((field) => {
        initialData[field.name] =
          item[field.name as keyof T] ?? field.value ?? "";
      });
      setFormData(initialData);
      setProjectIds(
        Array.isArray(initialData.projectIds) ? initialData.projectIds : [],
      );
      setError(null);
      setOpenCronPreviewField(null);
    }
  }, [item, fields]);

  useEffect(() => {
    if (!isOpen) {
      resetDialogTextInteractionState();
    }

    return () => {
      resetDialogTextInteractionState();
    };
  }, [isOpen]);

  if (!isOpen || !item) return null;

  const handleChange = (name: string, value: any) => {
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
    if (name === "projectIds") {
      setProjectIds(Array.isArray(value) ? value : []);
    }
    // 將改變告知父元件或其他需要知道的地方，整個新的 formData 都會被傳過去
    onChangeAll?.({ ...formData, [name]: value });
  };

  const handleSave = async () => {
    try {
      setIsSaving(true);
      setError(null);

      const nextRunField = fields.find((field) => field.name === "nextRun");
      const cronField = fields.find((field) => field.type === "cron");
      const saveData = { ...formData };
      // 在 nextRun 不是 cronExpr 所預測的下一個執行時間時，就跳出confirm來確定nextRun
      // 然而，如果這是Joyride tour正在進行中，就不要跳出confirm，免得干擾教學
      if (!!nextRunField && !!cronField && !!!isRunning) {
        const cronExpr = cronField
          ? String(formData[cronField.name] ?? "")
          : "";
        const currentNextRun =
          item && typeof item === "object"
            ? (item as Record<string, any>).nextRun
            : undefined;
        const predictedNextRun = cronExpr
          ? getPredictedNextRun(cronExpr, new Date())
          : undefined;

        if (
          cronField &&
          nextRunField &&
          cronExpr &&
          predictedNextRun != null &&
          currentNextRun !== predictedNextRun
        ) {
          const shouldApply = window.confirm(
            t("table.scheduled.nextRunConfirm", {
              current: currentNextRun
                ? new Date(currentNextRun).toLocaleString()
                : t("table.notSet"),
              predicted: new Date(predictedNextRun).toLocaleString(),
            }),
          );

          if (shouldApply) {
            saveData.nextRun = predictedNextRun;
            setFormData((prev) => ({ ...prev, nextRun: predictedNextRun }));
          }
        }
      }

      await onSave(saveData);
      onClose(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : t("dialog.saveFailed"));
    } finally {
      setIsSaving(false);
      if (isRunning && activeStep?.id === "edit-dialog-save-button") {
        nextStep();
      }
    }
  };

  function dataTourForField(field: DialogField): string | undefined {
    switch (field.name) {
      case "title":
        return "edit-dialog-title-input";
      case "reminderOffsets":
        return "edit-dialog-reminder-offset-input";
      case "nextRun":
        return "edit-dialog-next-run-input";
      case "checkbox":
        return "edit-dialog-checkbox-input";
      default:
        return undefined;
    }
  }

  const renderCronField = (field: DialogField) => {
    const cronExpr = String(formData[field.name] ?? "");
    const [minute, hour, day, month, weekday] = getCronParts(cronExpr);
    const parts = [minute, hour, day, month, weekday];
    const previewRuns =
      openCronPreviewField === field.name
        ? getUpcomingOccurrences(buildCronExpr(parts))
        : [];

    const updateCronPart = (index: number, value: string) => {
      const nextParts = [...parts];
      nextParts[index] = value;
      handleChange(field.name, buildCronExpr(nextParts));
    };

    const labels = [
      t("table.scheduled.cronMinute"),
      t("table.scheduled.cronHour"),
      t("table.scheduled.cronDay"),
      t("table.scheduled.cronMonth"),
      t("table.scheduled.cronWeekday"),
    ];

    const placeholders = ["0", "9", "*", "*", "*"];

    return (
      <div className="space-y-3">
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
          {parts.map((value, index) => (
            <div key={`${field.name}-${labels[index]}`}>
              <div className="mb-1 text-xs text-gray-500">{labels[index]}</div>
              <input
                id={index === 0 ? field.name : undefined}
                value={value}
                placeholder={placeholders[index]}
                onChange={(e) => updateCronPart(index, e.target.value)}
                className="w-full min-w-0 px-3 py-2 border border-gray-300 rounded-md font-mono text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() =>
              setOpenCronPreviewField((prev) =>
                prev === field.name ? null : field.name,
              )
            }
            className="px-3 py-2 border border-gray-300 rounded-md text-sm hover:bg-gray-100"
          >
            {t("table.scheduled.previewButton")}
          </button>
          <div className="min-w-0 font-mono text-xs text-gray-500">
            {buildCronExpr(parts)}
          </div>
        </div>

        {openCronPreviewField === field.name && (
          <div className="rounded-md border border-gray-200 bg-gray-50 p-3">
            <div className="mb-2 text-sm font-medium text-gray-800">
              {t("table.scheduled.previewTitle")}
            </div>
            {previewRuns.length === 0 ? (
              <div className="text-sm text-red-600">
                {t("table.scheduled.previewEmpty")}
              </div>
            ) : (
              <>
                <div className="mb-2 text-xs text-gray-500">
                  {t("table.scheduled.previewCount", { n: previewRuns.length })}
                </div>
                <ol className="max-h-56 list-decimal overflow-y-auto pl-5 text-sm text-gray-800 space-y-1">
                  {previewRuns.map((run) => (
                    <li key={run}>{new Date(run).toLocaleString()}</li>
                  ))}
                </ol>
              </>
            )}
          </div>
        )}
      </div>
    );
  };

  const renderRRuleField = (field: DialogField) => {
    const rruleValue = String(formData[field.name] ?? "");
    const prevNextRun = String(formData["nextRun"] ?? "");
    const previewRuns =
      openCronPreviewField === field.name
        ? getPreviewRuns(
            rruleValue,
            new Date(Number.parseInt(prevNextRun)),
            10,
            new Date(),
          )
        : [];
    return (
      <div>
        <input
          type="text"
          id={field.name}
          name={field.name}
          value={rruleValue}
          readOnly={true} // 先強制為不可輸入好了
          onChange={(e) => handleChange(field.name, e.target.value)}
          className="w-full min-w-0 px-3 py-2 border border-gray-300 rounded-md font-mono text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
        />
        {rruleValue && prevNextRun && (
          <button
            type="button"
            onClick={() => setOpenCronPreviewField(field.name)}
            className="px-3 py-2 border border-gray-300 rounded-md text-sm hover:bg-gray-100"
          >
            {t("table.scheduled.previewButton")}
          </button>
        )}
        {openCronPreviewField === field.name && (
          <div className="rounded-md border border-gray-200 bg-gray-50 p-3">
            <div className="mb-2 text-sm font-medium text-gray-800">
              {t("table.scheduled.previewTitle")}
            </div>
            {previewRuns.length === 0 ? (
              <div className="text-sm text-red-600">
                {t("table.scheduled.previewEmpty")}
              </div>
            ) : (
              <>
                <div className="mb-2 text-xs text-gray-500">
                  {t("table.scheduled.previewCount", { n: previewRuns.length })}
                </div>
                <ol className="max-h-56 list-decimal overflow-y-auto pl-5 text-sm text-gray-800 space-y-1">
                  {previewRuns.map((run) => (
                    <li key={run.toString()}>
                      {new Date(run).toLocaleString()}
                    </li>
                  ))}
                </ol>
              </>
            )}
          </div>
        )}
      </div>
    );
  };
  return (
    <div
      className="fixed inset-0 z-50 flex flex-col justify-end sm:justify-center items-center bg-black/50 pointer-events-auto safe-padding-bottom"
      onClick={() => onClose(false)}
    >
      <div
        className="bg-white w-full sm:max-w-md rounded-t-lg sm:rounded-lg p-2.5 shadow-lg max-h-[90vh] sm:max-h-[80vh] flex flex-col overflow-y-auto overflow-x-hidden pointer-events-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <h2 className="text-lg font-bold mb-4 shrink-0">{title}</h2>

        {error && (
          <div className="mb-4 p-3 bg-red-50 border border-red-200 text-red-600 rounded text-sm shrink-0">
            {error}
          </div>
        )}

        <div className="space-y-4 mb-6 flex-1 overflow-y-auto overflow-x-hidden pr-2">
          {fields.map((field) => (
            <section
              key={field.name}
              className={
                "rounded-xl border border-gray-200 bg-white p-1 shadow-sm" +
                (["checkbox"].includes(field.type)
                  ? " flex flex-row flex-wrap justify-between align-baseline"
                  : "")
              }
            >
              <div className="flex items-left flex-direction-row">
                <label
                  htmlFor={field.name}
                  className="block text-[1rem] font-medium self-center text-gray-700 mb-1"
                >
                  {field.label}
                </label>
                {field.type === "cron" ? (
                  <>
                    <button
                      type="button"
                      onClick={() => handleChange(field.name, "")}
                      className="px-2 py-1 text-xl text-blue-600 hover:underline"
                    >
                      {"🧹"}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleChange(field.name, "0 9 * * *")}
                      className="px-2 py-1 text-xl text-blue-600 hover:underline"
                    >
                      {"🕘"}
                    </button>
                  </>
                ) : null}
              </div>

              {field.type === "select" ? (
                <select
                  id={field.name}
                  value={formData[field.name] ?? ""}
                  aria-readonly={field.readOnly ?? false}
                  onChange={(e) => handleChange(field.name, e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="">
                    {t("dialog.select")} {field.label}
                  </option>
                  {field.options?.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              ) : field.type === "cron" ? (
                renderCronField(field)
              ) : field.type === "rrule" ? (
                renderRRuleField(field)
              ) : field.type === "datetime" ? (
                // 若為 Android，改用 flatpickr，最右邊再一個清除時間按鈕
                getDeviceType() === "Android" ||
                capabilitiesAndKind.kind === "android" ? (
                  <div className="flex items-center">
                    <Flatpickr
                      id={field.name}
                      value={formData[field.name] ?? ""}
                      data-tour={dataTourForField(field)}
                      onClose={(
                        selectedDates, //若使用 onChange 會一直跳回主頁
                      ) =>
                        handleChange(
                          field.name,
                          selectedDates[0]?.getTime() ?? "",
                        )
                      }
                      options={{
                        enableTime: true,
                        dateFormat: "Y-m-d H:i",
                        time_24hr: false,
                        disableMobile: true,
                        // allowInput: true,
                      }}
                      className="w-full min-w-0 max-w-full box-border px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                    <button
                      type="button"
                      onClick={() => handleChange(field.name, "")}
                      className="ml-2 px-2 py-1 text-xl text-blue-600 hover:underline"
                    >
                      {"🧹"}
                    </button>
                  </div>
                ) : (
                  <input
                    id={field.name}
                    type="datetime-local"
                    readOnly={field.readOnly ?? false}
                    data-tour={dataTourForField(field)}
                    value={
                      typeof formData[field.name] === "number"
                        ? formatToDateTimeLocal(formData[field.name])
                        : (formData[field.name] ?? "")
                    }
                    onChange={(e) => handleChange(field.name, e.target.value)}
                    className="w-full min-w-0 max-w-full box-border px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                )
              ) : field.type === "number" ? (
                <input
                  id={field.name}
                  type="number"
                  readOnly={field.readOnly ?? false}
                  value={formData[field.name] ?? ""}
                  onChange={(e) =>
                    handleChange(
                      field.name,
                      e.target.value ? Number(e.target.value) : "",
                    )
                  }
                  min={field.min}
                  max={field.max}
                  placeholder={field.placeholder}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              ) : field.type === "projectIds" ? (
                <ProjectTreeSelector
                  key={`editdialog-project-tree-selector-${field.name}`}
                  iniSelectedIds={projectIds}
                  onChange={(newSelectedIds) =>
                    handleChange(field.name, newSelectedIds)
                  }
                  allowEdit={true}
                />
              ) : field.type === "checkbox" ? (
                <input
                  id={field.name}
                  type="checkbox"
                  readOnly={field.readOnly ?? false}
                  data-tour={dataTourForField(field)}
                  checked={formData[field.name] ?? false}
                  onChange={(e) => handleChange(field.name, e.target.checked)}
                  // className="w-full min-w-0 max-w-full box-border px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              ) : (
                <textarea
                  id={field.name}
                  data-tour={dataTourForField(field)}
                  readOnly={field.readOnly ?? false}
                  value={formData[field.name] ?? ""}
                  onChange={(e) => handleChange(field.name, e.target.value)}
                  onBlur={handleDialogTextFieldInteractionEnd}
                  placeholder={field.placeholder}
                  rows={3}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
                />
              )}
              {field.helpText && (
                <p className="mt-1 text-xs text-gray-500">{field.helpText}</p>
              )}
            </section>
          ))}
        </div>

        <div className="flex items-center justify-between gap-3 shrink-0 pt-4 border-t">
          <div className="flex items-center gap-2">{footerLeft}</div>
          <div className="flex gap-3 justify-end">
            <button
              onClick={() => onClose(false)}
              onTouchEnd={(event) =>
                handleDialogActionTouchEnd(event, () => onClose(false))
              }
              disabled={isSaving}
              className="px-4 py-2 text-gray-700 bg-gray-100 hover:bg-gray-200 rounded-md transition-colors disabled:opacity-50"
            >
              {t("dialog.cancel")}
            </button>
            <button
              data-tour="edit-dialog-save-button"
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                handleSave();
              }}
              onTouchEnd={(event) =>
                handleDialogActionTouchEnd(event, handleSave)
              }
              disabled={isSaving}
              className="px-4 py-2 bg-blue-500 hover:bg-blue-600 text-white rounded-md transition-colors disabled:opacity-50"
            >
              {isSaving ? t("dialog.saving") : t("dialog.save")}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
