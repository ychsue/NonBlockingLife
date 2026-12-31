import { useCallback, useEffect, useMemo, useState } from "react";
import dayjs from "dayjs";
import {
  addHealthObservation,
  createHealthEpisode,
  findActiveEpisodesByName,
  getEpisodeObservations,
  getHealthEpisodeSummaries,
  updateHealthEpisodeName,
  updateHealthEpisodeProjects,
  updateHealthEpisodeUrls,
  updateHealthObservation,
  updateHealthObservationUrls,
  type HealthEpisodeSummary,
} from "../../db/index";
import type {
  HealthEpisode,
  HealthObservation,
  HealthTrend,
} from "../../db/schema";
import type { HealthUrlContext } from "../../hooks/useUrlAction";
import { BaseDialog } from "../tables/BaseDialog";
import { ProjectTreeSelector } from "../ProjectTreeSelector";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { useAppStore } from "../../store/appStore";
import {
  buildHealthEpisodeMarkdown,
  downloadHealthMarkdown,
} from "../../utils/healthExport";
import { recentHealthSuggestions } from "../../utils/healthLinks";
import { HealthLinksInput, HealthLinksList } from "./HealthLinks";
import { EpisodeTaskAction } from "./EpisodeTaskAction";

type HealthFilter = "all" | "active" | "resolved";
type DialogState =
  | { type: "create" }
  | { type: "update"; episode: HealthEpisode }
  | { type: "reopen"; episode: HealthEpisode }
  | { type: "duplicates"; name: string; episodes: HealthEpisode[]; draft: ObservationDraft }
  | { type: "edit-name"; episode: HealthEpisode }
  | { type: "edit-projects"; episode: HealthEpisode }
  | { type: "edit-observation"; observation: HealthObservation }
  | { type: "edit-episode-urls"; episode: HealthEpisode }
  | { type: "edit-observation-urls"; observation: HealthObservation }
  | { type: "export"; episode: HealthEpisode }
  | null;

interface ObservationDraft {
  occurredAt: string;
  score: string;
  note: string;
  projectIds: string[];
  trend: HealthTrend | "";
  urls: string;
}

function createId(prefix: string): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return `${prefix}-${crypto.randomUUID()}`;
  }
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

function toLocalDateTime(timestamp: number): string {
  return dayjs(timestamp).format("YYYY-MM-DDTHH:mm");
}

function parseLocalDateTime(value: string): number {
  const timestamp = dayjs(value).valueOf();
  if (!Number.isFinite(timestamp)) throw new Error("時間格式不正確");
  return timestamp;
}

function parseScore(value: string): number | undefined {
  if (!value.trim()) return undefined;
  const score = Number(value);
  if (!Number.isInteger(score) || score < 0 || score > 10) {
    throw new Error("程度必須是 0 到 10 的整數");
  }
  return score;
}

function newDraft(projectIds: string[] = []): ObservationDraft {
  return {
    occurredAt: toLocalDateTime(Date.now()),
    score: "",
    note: "",
    projectIds: [...projectIds],
    trend: "",
    urls: "",
  };
}

function trendLabel(trend?: HealthTrend): string {
  return (
    {
      worse: "變差",
      same: "差不多",
      better: "好轉",
      resolved: "已結束",
    } as const
  )[trend ?? "same"];
}

function statusLabel(status: HealthEpisode["status"]): string {
  return status === "active" ? "Active" : "已結束";
}

function formatTime(timestamp: number): string {
  return dayjs(timestamp).format("YYYY/MM/DD HH:mm");
}

function Dialog({
  title,
  onClose,
  children,
}: {
  title: string;
  onClose: () => void;
  children: React.ReactNode;
}) {
  return (
    <BaseDialog isOpen onClose={onClose}>
      <div className="max-h-[90vh] overflow-y-auto p-5">
        <div className="mb-4 flex items-center justify-between gap-4">
          <h2 className="text-lg font-semibold">{title}</h2>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full px-3 py-1 text-xl text-gray-500 hover:bg-gray-100"
            aria-label="關閉"
          >
            ×
          </button>
        </div>
        {children}
      </div>
    </BaseDialog>
  );
}

function ObservationFields({
  draft,
  setDraft,
  includeTrend,
}: {
  draft: ObservationDraft;
  setDraft: (draft: ObservationDraft) => void;
  includeTrend: boolean;
}) {
  return (
    <div className="space-y-4">
      {includeTrend && (
        <div>
          <div className="mb-2 text-sm font-medium">狀況</div>
          <div className="grid grid-cols-3 gap-2">
            {(["worse", "same", "better"] as const).map((trend) => (
              <button
                key={trend}
                type="button"
                onClick={() => setDraft({ ...draft, trend })}
                className={`rounded-lg border px-3 py-3 text-sm ${
                  draft.trend === trend
                    ? "border-blue-500 bg-blue-50 font-semibold text-blue-700"
                    : "border-gray-200 bg-white"
                }`}
              >
                {trendLabel(trend)}
              </button>
            ))}
          </div>
        </div>
      )}
      <div className="grid grid-cols-2 gap-3">
        <label className="text-sm">
          嚴重程度（選填）
          <input
            type="number"
            min={0}
            max={10}
            step={1}
            value={draft.score}
            onChange={(event) =>
              setDraft({ ...draft, score: event.target.value })
            }
            className="mt-1 block w-full rounded-lg border border-gray-300 px-3 py-2"
            aria-label="嚴重程度（選填）"
            placeholder="0–10"
          />
        </label>
        <label className="text-sm">
          實際時間
          <input
            type="datetime-local"
            value={draft.occurredAt}
            onChange={(event) =>
              setDraft({ ...draft, occurredAt: event.target.value })
            }
            className="mt-1 block w-full rounded-lg border border-gray-300 px-3 py-2"
          />
        </label>
      </div>
      <label className="block text-sm">
        備註（選填）
        <textarea
          value={draft.note}
          onChange={(event) => setDraft({ ...draft, note: event.target.value })}
          className="mt-1 block min-h-20 w-full rounded-lg border border-gray-300 px-3 py-2"
        />
      </label>
      <HealthLinksInput
        label="本次紀錄連結"
        value={draft.urls}
        onChange={(urls) => setDraft({ ...draft, urls })}
      />
      <div className="block text-sm">
        Project（選填，不會阻塞儲存）
        <ProjectTreeSelector
          iniSelectedIds={draft.projectIds}
          onChange={(projectIds) => setDraft({ ...draft, projectIds })}
          placeholder="不選 Project"
          className="mt-1"
        />
        <p className="mt-1 text-xs text-amber-700">
          Episode／Observation 為本機資料；Project 名稱與結構仍依原本設定同步。
        </p>
      </div>
    </div>
  );
}

export function HealthPage({ context }: { context: HealthUrlContext }) {
  const [summaries, setSummaries] = useState<HealthEpisodeSummary[]>([]);
  const [selectedId, setSelectedId] = useState<string | undefined>(
    context.episodeId,
  );
  const [observations, setObservations] = useState<HealthObservation[]>([]);
  const [filter, setFilter] = useState<HealthFilter>("all");
  const [dialog, setDialog] = useState<DialogState>(null);
  const [draft, setDraft] = useState<ObservationDraft>(
    newDraft(context.projectId ? [context.projectId] : []),
  );
  const [name, setName] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [episodeUrls, setEpisodeUrls] = useState("");
  const [editUrls, setEditUrls] = useState("");
  const [exportDoctorNote, setExportDoctorNote] = useState("");
  const [includeExportProjects, setIncludeExportProjects] = useState(false);
  const [includeExportUrls, setIncludeExportUrls] = useState(false);
  const [showExportPreview, setShowExportPreview] = useState(false);
  const [exportMessage, setExportMessage] = useState("");
  const projects = useAppStore((state) => state.projects);

  const load = useCallback(async () => {
    const nextSummaries = await getHealthEpisodeSummaries();
    setSummaries(nextSummaries);
  }, []);

  useEffect(() => {
    void load().catch((reason) => {
      setError(reason instanceof Error ? reason.message : String(reason));
    });
  }, [load]);

  useEffect(() => {
    setSelectedId(context.episodeId);
    if (context.projectId) {
      setDraft((current) => ({
        ...current,
        projectIds: context.projectId ? [context.projectId] : [],
      }));
    }
  }, [context]);

  useEffect(() => {
    if (!selectedId) {
      setObservations([]);
      return;
    }
    void getEpisodeObservations(selectedId)
      .then(setObservations)
      .catch((reason) => {
        setError(reason instanceof Error ? reason.message : String(reason));
      });
  }, [selectedId, summaries]);

  const selectedEpisode = summaries.find(
    (item) => item.episode.id === selectedId,
  )?.episode;
  const visibleSummaries = useMemo(
    () =>
      summaries.filter(
        ({ episode }) => filter === "all" || episode.status === filter,
      ),
    [filter, summaries],
  );
  const suggestions = useMemo(
    () => recentHealthSuggestions(summaries.map(({ episode }) => episode)),
    [summaries],
  );

  const closeDialog = () => {
    setDialog(null);
    setError("");
    setDraft(newDraft(context.projectId ? [context.projectId] : []));
  };

  const openExport = (episode: HealthEpisode) => {
    setExportDoctorNote("");
    setIncludeExportProjects(false);
    setIncludeExportUrls(false);
    setShowExportPreview(false);
    setExportMessage("");
    setDialog({ type: "export", episode });
  };

  const exportMarkdown = useMemo(() => {
    if (dialog?.type !== "export") return "";
    return buildHealthEpisodeMarkdown(dialog.episode, observations, {
      doctorNote: exportDoctorNote,
      includeProjects: includeExportProjects,
      includeUrls: includeExportUrls,
      projects,
    });
  }, [
    dialog,
    exportDoctorNote,
    includeExportProjects,
    includeExportUrls,
    observations,
    projects,
  ]);

  const refresh = async (episodeId?: string) => {
    await load();
    if (episodeId) setSelectedId(episodeId);
  };

  const openCreate = () => {
    setName("");
    setEpisodeUrls("");
    setDraft(newDraft(context.projectId ? [context.projectId] : []));
    setDialog({ type: "create" });
  };

  const submitCreate = async (forceNew = false) => {
    const normalizedName = name.trim();
    if (!normalizedName) {
      setError("請輸入症狀名稱");
      return;
    }

    setSaving(true);
    setError("");
    try {
      if (!forceNew) {
        const duplicates = await findActiveEpisodesByName(normalizedName);
        if (duplicates.length > 0) {
          setDialog({
            type: "duplicates",
            name: normalizedName,
            episodes: duplicates,
            draft,
          });
          return;
        }
      }
      const episodeId = createId("episode");
      await createHealthEpisode({
        id: episodeId,
        observationId: createId("observation"),
        name: normalizedName,
        occurredAt: parseLocalDateTime(draft.occurredAt),
        score: parseScore(draft.score),
        note: draft.note.trim() || undefined,
        projectIds: draft.projectIds.length > 0 ? draft.projectIds : undefined,
        urls: episodeUrls.split("\n"),
        observationUrls: draft.urls.split("\n"),
      });
      setDialog(null);
      await refresh(episodeId);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : String(reason));
    } finally {
      setSaving(false);
    }
  };

  const submitObservation = async (
    episode: HealthEpisode,
    transition?: "resolved" | "reopened",
  ) => {
    setSaving(true);
    setError("");
    try {
      const trend =
        transition === "resolved"
          ? "resolved"
          : draft.trend
            ? draft.trend
            : undefined;
      await addHealthObservation({
        id: createId("observation"),
        episodeId: episode.id,
        occurredAt: parseLocalDateTime(draft.occurredAt),
        score: parseScore(draft.score),
        trend,
        statusTransition: transition,
        note: draft.note.trim() || undefined,
        projectIds: draft.projectIds.length > 0 ? draft.projectIds : undefined,
        urls: draft.urls.split("\n"),
      });
      setDialog(null);
      await refresh(episode.id);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : String(reason));
    } finally {
      setSaving(false);
    }
  };

  const submitName = async (episode: HealthEpisode) => {
    setSaving(true);
    setError("");
    try {
      await updateHealthEpisodeName(episode.id, name);
      setDialog(null);
      await refresh(episode.id);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : String(reason));
    } finally {
      setSaving(false);
    }
  };

  const submitObservationEdit = async (observation: HealthObservation) => {
    setSaving(true);
    setError("");
    try {
      await updateHealthObservation(observation.id, {
        occurredAt: parseLocalDateTime(draft.occurredAt),
        score: parseScore(draft.score),
        trend: draft.trend || undefined,
        note: draft.note.trim() || undefined,
        projectIds: draft.projectIds.length > 0 ? draft.projectIds : undefined,
        urls: draft.urls.split("\n"),
      });
      setDialog(null);
      await refresh(observation.targetId);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : String(reason));
    } finally {
      setSaving(false);
    }
  };

  return (
    <section className="mx-auto w-full max-w-7xl px-3 py-4 sm:px-5">
      <div className="mb-4 flex items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold">不舒服</h1>
          <p className="text-sm text-gray-500">資料只儲存在這台裝置</p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="rounded-xl bg-blue-600 px-4 py-3 font-semibold text-white shadow-sm"
        >
          + 新增狀況
        </button>
      </div>

      {error && !dialog && (
        <div className="mb-4 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
          {error}
        </div>
      )}

      <div className="lg:grid lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] lg:gap-4">
        <div className={selectedId ? "hidden lg:block" : "block"}>
          <div className="mb-3 flex gap-2 rounded-xl bg-gray-100 p-1">
            {(["all", "active", "resolved"] as const).map((value) => (
              <button
                key={value}
                type="button"
                onClick={() => setFilter(value)}
                className={`flex-1 rounded-lg px-3 py-2 text-sm ${
                  filter === value
                    ? "bg-white font-semibold text-gray-900 shadow-sm"
                    : "text-gray-500"
                }`}
              >
                {value === "all"
                  ? "All"
                  : value === "active"
                    ? "Active"
                    : "Resolved"}
              </button>
            ))}
          </div>

          {visibleSummaries.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-gray-300 bg-white p-8 text-center text-gray-500">
              {summaries.length === 0
                ? "還沒有紀錄，先新增目前的狀況。"
                : "這個篩選沒有資料。"}
            </div>
          ) : (
            <div className="space-y-3">
              {visibleSummaries.map(({ episode, latestObservation }) => (
                <article
                  key={episode.id}
                  className={`rounded-2xl border bg-white p-4 shadow-sm ${
                    selectedId === episode.id
                      ? "border-blue-400 ring-2 ring-blue-100"
                      : "border-gray-200"
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => setSelectedId(episode.id)}
                    className="w-full text-left"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <h2 className="text-lg font-semibold">{episode.name}</h2>
                        <p className="mt-1 text-sm text-gray-500">
                          {formatTime(episode.startedAt)} 開始
                        </p>
                      </div>
                      <span
                        className={`rounded-full px-2 py-1 text-xs ${
                          episode.status === "active"
                            ? "bg-amber-100 text-amber-800"
                            : "bg-green-100 text-green-800"
                        }`}
                      >
                        {statusLabel(episode.status)}
                      </span>
                    </div>
                    <div className="mt-3 flex items-end justify-between gap-3">
                      <p className="text-sm text-gray-600">
                        {latestObservation?.score !== undefined
                          ? `${latestObservation.score}/10`
                          : latestObservation?.note || "尚未記錄程度"}
                      </p>
                      <span className="text-sm font-medium text-blue-600">
                        查看 Detail →
                      </span>
                    </div>
                  </button>
                  {episode.status === "active" && (
                    <button
                      type="button"
                      onClick={() => {
                        setDraft(newDraft(episode.projectIds));
                        setDialog({ type: "update", episode });
                      }}
                      className="mt-3 w-full rounded-lg border border-blue-200 bg-blue-50 px-3 py-2 text-sm font-semibold text-blue-700"
                    >
                      更新
                    </button>
                  )}
                </article>
              ))}
            </div>
          )}
        </div>

        <div
          className={
            selectedId
              ? "block"
              : "hidden rounded-2xl border border-dashed border-gray-300 bg-white p-8 text-center text-gray-500 lg:block"
          }
        >
          {!selectedEpisode ? (
            <p className="lg:py-16">從左側選擇一筆狀況查看 Detail。</p>
          ) : (
            <div>
              <button
                type="button"
                onClick={() => setSelectedId(undefined)}
                className="mb-3 text-sm font-medium text-blue-600 lg:hidden"
              >
                ← 返回 Overview
              </button>
              <div className="rounded-2xl border border-gray-200 bg-white p-4 shadow-sm sm:p-5">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h2 className="text-xl font-bold">{selectedEpisode.name}</h2>
                    <p className="mt-1 text-sm text-gray-500">
                      {statusLabel(selectedEpisode.status)} · 開始於{" "}
                      {formatTime(selectedEpisode.startedAt)}
                    </p>
                  </div>
                  <div className="flex shrink-0 flex-col gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setName(selectedEpisode.name);
                        setDialog({
                          type: "edit-name",
                          episode: selectedEpisode,
                        });
                      }}
                      className="rounded-lg border border-gray-200 px-3 py-2 text-sm"
                    >
                      改名稱
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setDraft(newDraft(selectedEpisode.projectIds));
                        setDialog({
                          type: "edit-projects",
                          episode: selectedEpisode,
                        });
                      }}
                      className="rounded-lg border border-gray-200 px-3 py-2 text-sm"
                    >
                      改 Project
                    </button>
                  </div>
                </div>

                <div className="mt-4">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-sm font-semibold">狀況連結</h3>
                    <button
                      type="button"
                      onClick={() => {
                        setEditUrls((selectedEpisode.urls ?? []).join("\n"));
                        setDialog({ type: "edit-episode-urls", episode: selectedEpisode });
                      }}
                      className="rounded-lg border border-gray-200 px-2 py-1 text-xs"
                    >
                      編輯連結
                    </button>
                  </div>
                  <HealthLinksList urls={selectedEpisode.urls} />
                </div>
                <div className="mt-4 grid grid-cols-2 gap-2">
                  {selectedEpisode.status === "active" ? (
                    <>
                      <button
                        type="button"
                        onClick={() => {
                          setDraft(newDraft(selectedEpisode.projectIds));
                          setDialog({ type: "update", episode: selectedEpisode });
                        }}
                        className="rounded-xl bg-blue-600 px-3 py-3 font-semibold text-white"
                      >
                        更新狀況
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setDraft({
                            ...newDraft(selectedEpisode.projectIds),
                            trend: "resolved",
                          });
                          setDialog({ type: "update", episode: selectedEpisode });
                        }}
                        className="rounded-xl border border-green-300 bg-green-50 px-3 py-3 font-semibold text-green-800"
                      >
                        已結束
                      </button>
                    </>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        setDraft(newDraft(selectedEpisode.projectIds));
                        setDialog({ type: "reopen", episode: selectedEpisode });
                      }}
                      className="col-span-2 rounded-xl border border-amber-300 bg-amber-50 px-3 py-3 font-semibold text-amber-800"
                    >
                      重新開啟
                    </button>
                  )}
                </div>
                <EpisodeTaskAction key={selectedEpisode.id} episode={selectedEpisode} />
              </div>

              <div className="mt-4 rounded-2xl border border-gray-200 bg-white p-4 sm:p-5">
                <div className="flex items-center justify-between gap-3">
                  <h3 className="font-semibold">時間軸</h3>
                  <button
                    type="button"
                    onClick={() => openExport(selectedEpisode)}
                    className="rounded-lg border border-gray-200 px-3 py-2 text-sm font-medium"
                  >
                    匯出 Markdown
                  </button>
                </div>
                <div className="mt-4 space-y-4">
                  {observations.map((observation) => (
                    <div
                      key={observation.id}
                      className="relative border-l-2 border-gray-200 pl-4"
                    >
                      <div className="absolute -left-[5px] top-1 h-2 w-2 rounded-full bg-blue-500" />
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <p className="text-sm font-medium">
                            {formatTime(observation.occurredAt)}
                          </p>
                          <p className="mt-1 text-sm text-gray-600">
                            {observation.statusTransition === "resolved"
                              ? "已結束"
                              : observation.statusTransition === "reopened"
                                ? "重新開啟"
                                : observation.trend
                                  ? trendLabel(observation.trend)
                                  : "紀錄狀況"}
                            {observation.score !== undefined
                              ? ` · ${observation.score}/10`
                              : ""}
                          </p>
                          {observation.note && (
                            <p className="mt-1 whitespace-pre-wrap text-sm">
                              {observation.note}
                            </p>
                          )}
                          <HealthLinksList urls={observation.urls} />
                          <p className="mt-1 text-xs text-gray-400">
                            寫入於 {formatTime(observation.createdAt)}
                          </p>
                        </div>
                        {observation.statusTransition ? (
                          <button
                            type="button"
                            onClick={() => {
                              setEditUrls((observation.urls ?? []).join("\n"));
                              setDialog({ type: "edit-observation-urls", observation });
                            }}
                            className="shrink-0 rounded-lg border border-gray-200 px-2 py-1 text-xs"
                          >
                            編輯連結
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => {
                              setDraft({
                                occurredAt: toLocalDateTime(
                                  observation.occurredAt,
                                ),
                                score:
                                  observation.score === undefined
                                    ? ""
                                    : String(observation.score),
                                note: observation.note ?? "",
                                projectIds: observation.projectIds ?? [],
                                trend: observation.trend ?? "",
                                urls: (observation.urls ?? []).join("\n"),
                              });
                              setDialog({
                                type: "edit-observation",
                                observation,
                              });
                            }}
                            className="shrink-0 rounded-lg border border-gray-200 px-2 py-1 text-xs"
                          >
                            修正
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {dialog?.type === "create" && (
        <Dialog title="新增狀況" onClose={closeDialog}>
          <form
            onSubmit={(event) => {
              event.preventDefault();
              void submitCreate();
            }}
          >
            <div className="mb-4 flex flex-wrap gap-2">
              {suggestions.map((suggestion) => (
                <button
                  key={suggestion}
                  type="button"
                  onClick={() => setName(suggestion)}
                  className={`rounded-full border px-3 py-2 text-sm ${
                    name === suggestion
                      ? "border-blue-500 bg-blue-50 text-blue-700"
                      : "border-gray-200"
                  }`}
                >
                  {suggestion}
                </button>
              ))}
            </div>
            <label className="mb-4 block text-sm">
              名稱
              <input
                autoFocus
                value={name}
                onChange={(event) => setName(event.target.value)}
                className="mt-1 block w-full rounded-lg border border-gray-300 px-3 py-2 text-base"
                placeholder="例如：頭痛"
              />
            </label>
            <div className="mb-4">
              <HealthLinksInput
                label="狀況連結"
                value={episodeUrls}
                onChange={setEpisodeUrls}
              />
            </div>
            <ObservationFields
              draft={draft}
              setDraft={setDraft}
              includeTrend={false}
            />
            {error && <p className="mt-3 text-sm text-red-600">{error}</p>}
            <button
              type="submit"
              disabled={saving}
              className="mt-5 w-full rounded-xl bg-blue-600 px-4 py-3 font-semibold text-white disabled:opacity-50"
            >
              {saving ? "儲存中…" : "儲存"}
            </button>
          </form>
        </Dialog>
      )}

      {dialog?.type === "duplicates" && (
        <Dialog title={`已找到「${dialog.name}」`} onClose={closeDialog}>
          <p className="mb-4 text-sm text-gray-600">
            請確認要更新哪一筆，不要自動合併同名狀況。
          </p>
          <div className="space-y-2">
            {dialog.episodes.map((episode) => {
              const summary = summaries.find(
                (item) => item.episode.id === episode.id,
              );
              return (
                <button
                  key={episode.id}
                  type="button"
                  onClick={() => {
                    setSelectedId(episode.id);
                    setDialog(null);
                  }}
                  className="w-full rounded-xl border border-gray-200 p-3 text-left hover:bg-gray-50"
                >
                  <span className="font-semibold">{episode.name}</span>
                  <span className="mt-1 block text-sm text-gray-500">
                    {formatTime(episode.startedAt)} 開始
                    {summary?.latestObservation?.score !== undefined
                      ? ` · 最近 ${summary.latestObservation.score}/10`
                      : ""}
                  </span>
                </button>
              );
            })}
          </div>
          <button
            type="button"
            disabled={saving}
            onClick={() => {
              setDraft(dialog.draft);
              void submitCreate(true);
            }}
            className="mt-4 w-full rounded-xl border border-blue-300 bg-blue-50 px-4 py-3 font-semibold text-blue-700"
          >
            這次是新的一筆，新增一次
          </button>
        </Dialog>
      )}

      {dialog?.type === "update" && (
        <Dialog
          title={
            draft.trend === "resolved"
              ? `結束「${dialog.episode.name}」`
              : `更新「${dialog.episode.name}」`
          }
          onClose={closeDialog}
        >
          <form
            onSubmit={(event) => {
              event.preventDefault();
              void submitObservation(
                dialog.episode,
                draft.trend === "resolved" ? "resolved" : undefined,
              );
            }}
          >
            <ObservationFields
              draft={draft}
              setDraft={setDraft}
              includeTrend={draft.trend !== "resolved"}
            />
            {error && <p className="mt-3 text-sm text-red-600">{error}</p>}
            <button
              type="submit"
              disabled={saving}
              className="mt-5 w-full rounded-xl bg-blue-600 px-4 py-3 font-semibold text-white disabled:opacity-50"
            >
              {draft.trend === "resolved" ? "確認已結束" : "儲存更新"}
            </button>
          </form>
        </Dialog>
      )}

      {dialog?.type === "reopen" && (
        <Dialog title={`重新開啟「${dialog.episode.name}」`} onClose={closeDialog}>
          <form
            onSubmit={(event) => {
              event.preventDefault();
              void submitObservation(dialog.episode, "reopened");
            }}
          >
            <ObservationFields
              draft={draft}
              setDraft={setDraft}
              includeTrend={false}
            />
            <p className="mt-3 text-sm text-gray-500">
              建議在備註寫下重新開啟原因，時間軸會保留結案與重新開啟紀錄。
            </p>
            {error && <p className="mt-3 text-sm text-red-600">{error}</p>}
            <button
              type="submit"
              disabled={saving}
              className="mt-5 w-full rounded-xl bg-amber-600 px-4 py-3 font-semibold text-white disabled:opacity-50"
            >
              確認重新開啟
            </button>
          </form>
        </Dialog>
      )}

      {dialog?.type === "edit-name" && (
        <Dialog title="修正名稱" onClose={closeDialog}>
          <form
            onSubmit={(event) => {
              event.preventDefault();
              void submitName(dialog.episode);
            }}
          >
            <input
              autoFocus
              value={name}
              onChange={(event) => setName(event.target.value)}
              className="block w-full rounded-lg border border-gray-300 px-3 py-2"
            />
            {error && <p className="mt-3 text-sm text-red-600">{error}</p>}
            <button
              type="submit"
              disabled={saving}
              className="mt-5 w-full rounded-xl bg-blue-600 px-4 py-3 font-semibold text-white"
            >
              儲存
            </button>
          </form>
        </Dialog>
      )}

      {dialog?.type === "edit-observation" && (
        <Dialog title="修正 Observation" onClose={closeDialog}>
          <form
            onSubmit={(event) => {
              event.preventDefault();
              void submitObservationEdit(dialog.observation);
            }}
          >
            <ObservationFields
              draft={draft}
              setDraft={setDraft}
              includeTrend
            />
            {error && <p className="mt-3 text-sm text-red-600">{error}</p>}
            <button
              type="submit"
              disabled={saving}
              className="mt-5 w-full rounded-xl bg-blue-600 px-4 py-3 font-semibold text-white"
            >
              儲存修正
            </button>
          </form>
        </Dialog>
      )}

      {(dialog?.type === "edit-episode-urls" ||
        dialog?.type === "edit-observation-urls") && (
        <Dialog title="編輯連結" onClose={closeDialog}>
          <form
            onSubmit={(event) => {
              event.preventDefault();
              void (async () => {
                setSaving(true);
                setError("");
                try {
                  if (dialog.type === "edit-episode-urls") {
                    await updateHealthEpisodeUrls(dialog.episode.id, editUrls.split("\n"));
                    await refresh(dialog.episode.id);
                  } else {
                    await updateHealthObservationUrls(dialog.observation.id, editUrls.split("\n"));
                    await refresh(dialog.observation.targetId);
                  }
                  setDialog(null);
                } catch (reason) {
                  setError(reason instanceof Error ? reason.message : String(reason));
                } finally {
                  setSaving(false);
                }
              })();
            }}
          >
            <HealthLinksInput label="連結" value={editUrls} onChange={setEditUrls} />
            {error && <p className="mt-3 text-sm text-red-600">{error}</p>}
            <button type="submit" disabled={saving} className="mt-5 w-full rounded-xl bg-blue-600 px-4 py-3 font-semibold text-white disabled:opacity-50">
              儲存
            </button>
          </form>
        </Dialog>
      )}

      {dialog?.type === "edit-projects" && (
        <Dialog title={`修改「${dialog.episode.name}」的 Project`} onClose={closeDialog}>
          <p className="mb-4 text-sm text-gray-500">
            這會成為之後新增 Observation 的預設 Project；既有 Observation
            不會被修改。
          </p>
          <ProjectTreeSelector
            iniSelectedIds={draft.projectIds}
            onChange={(projectIds) => setDraft({ ...draft, projectIds })}
            placeholder="不選 Project"
          />
          <p className="mt-2 text-xs text-amber-700">
            這裡變更的是本機 Episode 的 Project 關聯。若新增或改名 Project，
            該 Project 本身仍會依原本同步設定上傳。
          </p>
          {error && <p className="mt-3 text-sm text-red-600">{error}</p>}
          <button
            type="button"
            disabled={saving}
            onClick={async () => {
              setSaving(true);
              setError("");
              try {
                await updateHealthEpisodeProjects(
                  dialog.episode.id,
                  draft.projectIds,
                );
                setDialog(null);
                await refresh(dialog.episode.id);
              } catch (reason) {
                setError(
                  reason instanceof Error ? reason.message : String(reason),
                );
              } finally {
                setSaving(false);
              }
            }}
            className="mt-5 w-full rounded-xl bg-blue-600 px-4 py-3 font-semibold text-white"
          >
            儲存
          </button>
        </Dialog>
      )}

      {dialog?.type === "export" && (
        <Dialog title={`匯出「${dialog.episode.name}」`} onClose={closeDialog}>
          <label className="block text-sm font-medium">
            給醫師的說明（選填）
            <textarea
              value={exportDoctorNote}
              onChange={(event) => setExportDoctorNote(event.target.value)}
              className="mt-1 min-h-20 w-full rounded-lg border border-gray-300 px-3 py-2"
              placeholder="例如：近期服用藥物、想請醫師特別確認的事項"
            />
          </label>
          <label className="mt-3 flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={includeExportProjects}
              onChange={(event) =>
                setIncludeExportProjects(event.target.checked)
              }
            />
            包含 Project 名稱
          </label>
          <label className="mt-3 flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={includeExportUrls}
              onChange={(event) => setIncludeExportUrls(event.target.checked)}
            />
            包含連結（網址可能含有敏感資訊）
          </label>
          <p className="mt-1 text-xs text-gray-500">此選項只控制連結欄位；備註內的網址仍會匯出。</p>
          <div className="mt-4 flex gap-2">
            <button
              type="button"
              onClick={() => setShowExportPreview(true)}
              className="rounded-lg bg-blue-600 px-3 py-2 text-sm font-semibold text-white"
            >
              預覽
            </button>
            <button
              type="button"
              onClick={async () => {
                try {
                  await navigator.clipboard.writeText(exportMarkdown);
                  setExportMessage("已複製 Markdown");
                } catch (reason) {
                  setExportMessage(
                    `複製失敗：${reason instanceof Error ? reason.message : String(reason)}`,
                  );
                }
              }}
              className="rounded-lg border border-gray-300 px-3 py-2 text-sm"
            >
              複製
            </button>
            <button
              type="button"
              onClick={() =>
                downloadHealthMarkdown(dialog.episode, exportMarkdown)
              }
              className="rounded-lg border border-gray-300 px-3 py-2 text-sm"
            >
              下載 .md
            </button>
            <button
              type="button"
              onClick={closeDialog}
              className="ml-auto rounded-lg border border-gray-300 px-3 py-2 text-sm"
            >
              取消
            </button>
          </div>
          {exportMessage && (
            <p className="mt-2 text-sm text-gray-600" role="status">
              {exportMessage}
            </p>
          )}
          {showExportPreview && (
            <div className="prose prose-sm mt-4 max-h-[45vh] overflow-y-auto rounded-xl border border-gray-200 bg-gray-50 p-4">
              <ReactMarkdown remarkPlugins={[remarkGfm]}>
                {exportMarkdown}
              </ReactMarkdown>
            </div>
          )}
        </Dialog>
      )}
    </section>
  );
}
