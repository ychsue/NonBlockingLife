import { useCallback, useEffect, useMemo, useState } from "react";
import dayjs from "dayjs";
import {
  addHealthObservation,
  createHealthEpisode,
  deleteHealthEpisode,
  deleteHealthObservation,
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
import { healthError, useHealthText, type HealthText } from "./healthText";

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
  | { type: "delete-observation"; observation: HealthObservation }
  | { type: "delete"; episode: HealthEpisode }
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

function parseLocalDateTime(value: string, t: HealthText): number {
  const timestamp = dayjs(value).valueOf();
  if (!Number.isFinite(timestamp)) throw new Error(t("invalidTime"));
  return timestamp;
}

function parseScore(value: string, t: HealthText): number | undefined {
  if (!value.trim()) return undefined;
  const score = Number(value);
  if (!Number.isInteger(score) || score < 0 || score > 10) {
    throw new Error(t("invalidScore"));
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

function trendLabel(t: HealthText, trend?: HealthTrend): string {
  return t(trend ?? "same");
}

function statusLabel(t: HealthText, status: HealthEpisode["status"]): string {
  return t(status);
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
  const t = useHealthText();
  return (
    <BaseDialog isOpen onClose={onClose}>
      <div className="max-h-[90vh] overflow-y-auto p-5">
        <div className="mb-4 flex items-center justify-between gap-4">
          <h2 className="text-lg font-semibold">{title}</h2>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full px-3 py-1 text-xl text-gray-500 hover:bg-gray-100"
            aria-label={t("close")}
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
  showDetails,
}: {
  draft: ObservationDraft;
  setDraft: (draft: ObservationDraft) => void;
  includeTrend: boolean;
  showDetails: boolean;
}) {
  const t = useHealthText();
  return (
    <div className="space-y-4">
      {includeTrend && (
        <div>
          <div className="mb-2 text-sm font-medium">{t("trend")}</div>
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
                {trendLabel(t, trend)}
              </button>
            ))}
          </div>
        </div>
      )}
      <label className="block text-sm">
        {t("score")}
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
          aria-label={t("score")}
          placeholder="0–10"
        />
      </label>
      <label className="block text-sm">
        {t("note")}
        <textarea
          value={draft.note}
          onChange={(event) =>
            setDraft({ ...draft, note: event.target.value })
          }
          rows={showDetails ? 4 : draft.note ? 4 : 1}
          className={`mt-1 block w-full resize-y rounded-lg border border-gray-300 px-3 py-2 transition-[min-height] ${
            showDetails || draft.note
              ? "min-h-20"
              : "min-h-10 focus:min-h-20"
          }`}
          placeholder={t("notePlaceholder")}
        />
      </label>
      {showDetails && (
        <div className="space-y-4">
          <label className="block text-sm">
            {t("time")}
            <input
              type="datetime-local"
              value={draft.occurredAt}
              onChange={(event) =>
                setDraft({ ...draft, occurredAt: event.target.value })
              }
              className="mt-1 block w-full rounded-lg border border-gray-300 px-3 py-2"
            />
          </label>
          <HealthLinksInput
            label={t("observationLinks")}
            value={draft.urls}
            onChange={(urls) => setDraft({ ...draft, urls })}
          />
          <div className="block text-sm">
            {t("projectOptional")}
            <ProjectTreeSelector
              iniSelectedIds={draft.projectIds}
              onChange={(projectIds) => setDraft({ ...draft, projectIds })}
              placeholder={t("noProject")}
              className="mt-1"
            />
            <p className="mt-1 text-xs text-amber-700">
              {t("projectPrivacy")}
            </p>
          </div>
        </div>
      )}
    </div>
  );
}

function DialogModeSwitch({
  compact,
  onChange,
}: {
  compact: boolean;
  onChange: (compact: boolean) => void;
}) {
  const t = useHealthText();
  return (
    <div className="mb-4 rounded-xl bg-gray-100 p-1">
      <div
        className="grid grid-cols-2 gap-1"
        role="group"
        aria-label={t("dialogMode")}
      >
        <button
          type="button"
          aria-pressed={compact}
          onClick={() => onChange(true)}
          className={`rounded-lg px-3 py-2 text-sm font-medium ${
            compact ? "bg-white text-blue-700 shadow-sm" : "text-gray-600"
          }`}
        >
          {t("compactMode")}
        </button>
        <button
          type="button"
          aria-pressed={!compact}
          onClick={() => onChange(false)}
          className={`rounded-lg px-3 py-2 text-sm font-medium ${
            !compact ? "bg-white text-blue-700 shadow-sm" : "text-gray-600"
          }`}
        >
          {t("fullMode")}
        </button>
      </div>
      <p className="mt-2 px-2 pb-1 text-xs text-gray-500">
        {compact ? t("compactHelp") : t("fullHelp")}
      </p>
    </div>
  );
}

export function HealthPage({ context }: { context: HealthUrlContext }) {
  const t = useHealthText();
  const locale = useAppStore((state) => state.locale);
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
  const [pendingEpisodeUrls, setPendingEpisodeUrls] = useState<string | null>(null);
  const [editUrls, setEditUrls] = useState("");
  const [exportDoctorNote, setExportDoctorNote] = useState("");
  const [includeExportProjects, setIncludeExportProjects] = useState(false);
  const [includeExportUrls, setIncludeExportUrls] = useState(false);
  const [compactDialog, setCompactDialog] = useState(true);
  const [showExportPreview, setShowExportPreview] = useState(false);
  const [exportMessage, setExportMessage] = useState("");
  const projects = useAppStore((state) => state.projects);

  const load = useCallback(async () => {
    const nextSummaries = await getHealthEpisodeSummaries();
    setSummaries(nextSummaries);
  }, []);

  useEffect(() => {
    void load().catch((reason) => {
      setError(healthError(reason, t));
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
        setError(healthError(reason, t));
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
    () => recentHealthSuggestions(summaries.map(({ episode }) => episode), [
      t("headache"), t("stomachache"), t("soreThroat"), t("fatigue"),
    ]),
    [summaries, locale],
  );

  const closeDialog = () => {
    setDialog(null);
    setError("");
    setDraft(newDraft(context.projectId ? [context.projectId] : []));
    setPendingEpisodeUrls(null);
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
      locale,
    });
  }, [
    dialog,
    exportDoctorNote,
    includeExportProjects,
    includeExportUrls,
    observations,
    projects,
    locale,
  ]);

  const refresh = async (episodeId?: string) => {
    await load();
    if (episodeId) setSelectedId(episodeId);
  };

  const openCreate = () => {
    setCompactDialog(true);
    setName("");
    setEpisodeUrls("");
    setDraft(newDraft(context.projectId ? [context.projectId] : []));
    setDialog({ type: "create" });
  };

  const submitCreate = async (forceNew = false) => {
    const normalizedName = name.trim();
    if (!normalizedName) {
      setError(t("needName"));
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
        occurredAt: parseLocalDateTime(draft.occurredAt, t),
        score: parseScore(draft.score, t),
        note: draft.note.trim() || undefined,
        projectIds: draft.projectIds.length > 0 ? draft.projectIds : undefined,
        urls: episodeUrls.split("\n"),
        observationUrls: draft.urls.split("\n"),
      });
      setDialog(null);
      await refresh(episodeId);
    } catch (reason) {
      setError(healthError(reason, t));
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
        occurredAt: parseLocalDateTime(draft.occurredAt, t),
        score: parseScore(draft.score, t),
        trend,
        statusTransition: transition,
        note: draft.note.trim() || undefined,
        projectIds: draft.projectIds.length > 0 ? draft.projectIds : undefined,
        urls: draft.urls.split("\n"),
        additionalEpisodeUrls: pendingEpisodeUrls?.split("\n"),
      });
      setDialog(null);
      setPendingEpisodeUrls(null);
      await refresh(episode.id);
    } catch (reason) {
      setError(healthError(reason, t));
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
      setError(healthError(reason, t));
    } finally {
      setSaving(false);
    }
  };

  const submitObservationEdit = async (observation: HealthObservation) => {
    setSaving(true);
    setError("");
    try {
      await updateHealthObservation(observation.id, {
        occurredAt: parseLocalDateTime(draft.occurredAt, t),
        score: parseScore(draft.score, t),
        trend: draft.trend || undefined,
        note: draft.note.trim() || undefined,
        projectIds: draft.projectIds.length > 0 ? draft.projectIds : undefined,
        urls: draft.urls.split("\n"),
      });
      setDialog(null);
      await refresh(observation.targetId);
    } catch (reason) {
      setError(healthError(reason, t));
    } finally {
      setSaving(false);
    }
  };

  const submitDelete = async (episode: HealthEpisode) => {
    setSaving(true);
    setError("");
    try {
      await deleteHealthEpisode(episode.id);
      setDialog(null);
      setObservations([]);
      setSelectedId(undefined);
      await load();
    } catch (reason) {
      setError(healthError(reason, t));
    } finally {
      setSaving(false);
    }
  };

  const submitObservationDelete = async (observation: HealthObservation) => {
    setSaving(true);
    setError("");
    try {
      await deleteHealthObservation(observation.id);
      setDialog(null);
      await refresh(observation.targetId);
    } catch (reason) {
      setError(healthError(reason, t));
    } finally {
      setSaving(false);
    }
  };

  return (
    <section className="mx-auto w-full max-w-7xl px-3 py-4 sm:px-5">
      <div className="mb-4 flex items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold">{t("health")}</h1>
          <p className="text-sm text-amber-700">{t("localOnly")}</p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="rounded-xl bg-blue-600 px-4 py-3 font-semibold text-white shadow-sm"
        >
          {t("add")}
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
                {t(value)}
              </button>
            ))}
          </div>

          {visibleSummaries.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-gray-300 bg-white p-8 text-center text-gray-500">
              {summaries.length === 0
                ? t("empty")
                : t("noResults")}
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
                          {t("started")} {formatTime(episode.startedAt)}
                        </p>
                      </div>
                      <span
                        className={`rounded-full px-2 py-1 text-xs ${
                          episode.status === "active"
                            ? "bg-amber-100 text-amber-800"
                            : "bg-green-100 text-green-800"
                        }`}
                      >
                        {statusLabel(t, episode.status)}
                      </span>
                    </div>
                    <div className="mt-3 flex items-end justify-between gap-3">
                      <p className="text-sm text-gray-600">
                        {latestObservation?.score !== undefined
                          ? `${latestObservation.score}/10`
                          : latestObservation?.note || t("noScore")}
                      </p>
                      <span className="text-sm font-medium text-blue-600">
                        {t("details")}
                      </span>
                    </div>
                  </button>
                  {episode.status === "active" && (
                    <button
                      type="button"
                      onClick={() => {
                        setCompactDialog(true);
                        setDraft(newDraft(episode.projectIds));
                        setDialog({ type: "update", episode });
                      }}
                      className="mt-3 w-full rounded-lg border border-blue-200 bg-blue-50 px-3 py-2 text-sm font-semibold text-blue-700"
                    >
                      {t("update")}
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
            <p className="lg:py-16">{t("choose")}</p>
          ) : (
            <div>
              <button
                type="button"
                onClick={() => setSelectedId(undefined)}
                className="mb-3 text-sm font-medium text-blue-600 lg:hidden"
              >
                {t("back")}
              </button>
              <div className="rounded-2xl border border-gray-200 bg-white p-4 shadow-sm sm:p-5">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h2 className="text-xl font-bold">{selectedEpisode.name}</h2>
                    <p className="mt-1 text-sm text-gray-500">
                      {statusLabel(t, selectedEpisode.status)} · {t("startedAt")}{" "}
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
                      {t("rename")}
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
                      {t("changeProject")}
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setDialog({ type: "delete", episode: selectedEpisode })
                      }
                      className="rounded-lg border border-red-200 px-3 py-2 text-sm text-red-700"
                    >
                      {t("delete")}
                    </button>
                  </div>
                </div>

                <div className="mt-4">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-sm font-semibold">{t("episodeLinks")}</h3>
                    <button
                      type="button"
                      onClick={() => {
                        setEditUrls((selectedEpisode.urls ?? []).join("\n"));
                        setDialog({ type: "edit-episode-urls", episode: selectedEpisode });
                      }}
                      className="rounded-lg border border-gray-200 px-2 py-1 text-xs"
                    >
                      {t("editLinks")}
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
                          setCompactDialog(true);
                          setDraft(newDraft(selectedEpisode.projectIds));
                          setDialog({ type: "update", episode: selectedEpisode });
                        }}
                        className="rounded-xl bg-blue-600 px-3 py-3 font-semibold text-white"
                      >
                        {t("updateCondition")}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setCompactDialog(true);
                          setDraft({
                            ...newDraft(selectedEpisode.projectIds),
                            trend: "resolved",
                          });
                          setDialog({ type: "update", episode: selectedEpisode });
                        }}
                        className="rounded-xl border border-green-300 bg-green-50 px-3 py-3 font-semibold text-green-800"
                      >
                        {t("resolved")}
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
                      {t("reopen")}
                    </button>
                  )}
                </div>
                <EpisodeTaskAction key={selectedEpisode.id} episode={selectedEpisode} />
              </div>

              <div className="mt-4 rounded-2xl border border-gray-200 bg-white p-4 sm:p-5">
                <div className="flex items-center justify-between gap-3">
                  <h3 className="font-semibold">{t("timeline")}</h3>
                  <button
                    type="button"
                    onClick={() => openExport(selectedEpisode)}
                    className="rounded-lg border border-gray-200 px-3 py-2 text-sm font-medium"
                  >
                    {t("exportMarkdown")}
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
                              ? t("resolved")
                              : observation.statusTransition === "reopened"
                                ? t("reopen")
                                : observation.trend
                                  ? trendLabel(t, observation.trend)
                                  : t("entry")}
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
                            {t("writtenAt")} {formatTime(observation.createdAt)}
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
                            {t("editLinks")}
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
                            {t("edit")}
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
        <Dialog title={t("add").replace(/^[+＋]\s*/, "")} onClose={closeDialog}>
          <form
            onSubmit={(event) => {
              event.preventDefault();
              void submitCreate();
            }}
          >
            <DialogModeSwitch compact={compactDialog} onChange={setCompactDialog} />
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
              {t("name")}
              <input
                autoFocus
                value={name}
                onChange={(event) => setName(event.target.value)}
                className="mt-1 block w-full rounded-lg border border-gray-300 px-3 py-2 text-base"
                placeholder={t("nameExample")}
              />
            </label>
            {!compactDialog && <div className="mb-4">
              <HealthLinksInput
                label={t("episodeLinks")}
                value={episodeUrls}
                onChange={setEpisodeUrls}
              />
            </div>}
            <ObservationFields
              draft={draft}
              setDraft={setDraft}
              includeTrend={false}
              showDetails={!compactDialog}
            />
            {error && <p className="mt-3 text-sm text-red-600">{error}</p>}
            <button
              type="submit"
              disabled={saving}
              className="mt-5 w-full rounded-xl bg-blue-600 px-4 py-3 font-semibold text-white disabled:opacity-50"
            >
              {saving ? t("saving") : t("save")}
            </button>
          </form>
        </Dialog>
      )}

      {dialog?.type === "duplicates" && (
        <Dialog title={t("found", { name: dialog.name })} onClose={closeDialog}>
          <p className="mb-4 text-sm text-gray-600">
            {t("duplicateHelp")}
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
                    const hasDraftDetails = Boolean(
                      dialog.draft.urls.trim() ||
                        dialog.draft.projectIds.length > 0 ||
                        episodeUrls.trim(),
                    );
                    setCompactDialog(!hasDraftDetails);
                    setSelectedId(episode.id);
                    setDraft(dialog.draft);
                    setPendingEpisodeUrls(episodeUrls);
                    setError("");
                    setDialog({ type: "update", episode });
                  }}
                  className="w-full rounded-xl border border-gray-200 p-3 text-left hover:bg-gray-50"
                >
                  <span className="font-semibold">{episode.name}</span>
                  <span className="mt-1 block text-sm text-gray-500">
                    {t("started")} {formatTime(episode.startedAt)}
                    {summary?.latestObservation?.score !== undefined
                      ? ` · ${t("recent")} ${summary.latestObservation.score}/10`
                      : ""}
                  </span>
                </button>
              );
            })}
          </div>
          {error && <p role="alert" className="mt-3 text-sm text-red-600">{error}</p>}
          <button type="button" onClick={() => { setError(""); setDialog({ type: "create" }); }} className="mt-4 w-full rounded-xl border border-gray-300 px-4 py-3 text-sm">
            {t("returnEdit")}
          </button>
          <button
            type="button"
            disabled={saving}
            onClick={() => {
              setDraft(dialog.draft);
              void submitCreate(true);
            }}
            className="mt-4 w-full rounded-xl border border-blue-300 bg-blue-50 px-4 py-3 font-semibold text-blue-700"
          >
            {t("createSeparate")}
          </button>
        </Dialog>
      )}

      {dialog?.type === "update" && (
        <Dialog
          title={
            draft.trend === "resolved"
              ? t("endTitle", { name: dialog.episode.name })
              : t("updateTitle", { name: dialog.episode.name })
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
            <DialogModeSwitch compact={compactDialog} onChange={setCompactDialog} />
            <ObservationFields
              draft={draft}
              setDraft={setDraft}
              includeTrend={draft.trend !== "resolved"}
              showDetails={!compactDialog}
            />
            {!compactDialog && pendingEpisodeUrls !== null && (
              <div className="mt-4">
                <HealthLinksInput
                  label={t("additionalLinks")}
                  value={pendingEpisodeUrls}
                  onChange={setPendingEpisodeUrls}
                />
                <p className="mt-1 text-xs text-gray-500">{t("additionalHelp")}</p>
              </div>
            )}
            {error && <p className="mt-3 text-sm text-red-600">{error}</p>}
            <button
              type="submit"
              disabled={saving}
              className="mt-5 w-full rounded-xl bg-blue-600 px-4 py-3 font-semibold text-white disabled:opacity-50"
            >
              {draft.trend === "resolved" ? t("confirmEnd") : t("saveUpdate")}
            </button>
          </form>
        </Dialog>
      )}

      {dialog?.type === "reopen" && (
        <Dialog title={t("reopenTitle", { name: dialog.episode.name })} onClose={closeDialog}>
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
              showDetails
            />
            <p className="mt-3 text-sm text-gray-500">
              {t("reopenHelp")}
            </p>
            {error && <p className="mt-3 text-sm text-red-600">{error}</p>}
            <button
              type="submit"
              disabled={saving}
              className="mt-5 w-full rounded-xl bg-amber-600 px-4 py-3 font-semibold text-white disabled:opacity-50"
            >
              {t("confirmReopen")}
            </button>
          </form>
        </Dialog>
      )}

      {dialog?.type === "edit-name" && (
        <Dialog title={t("editName")} onClose={closeDialog}>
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
              {t("save")}
            </button>
          </form>
        </Dialog>
      )}

      {dialog?.type === "edit-observation" && (
        <Dialog title={t("editObservation")} onClose={closeDialog}>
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
              showDetails
            />
            {error && <p className="mt-3 text-sm text-red-600">{error}</p>}
            <button
              type="submit"
              disabled={saving}
              className="mt-5 w-full rounded-xl bg-blue-600 px-4 py-3 font-semibold text-white"
            >
              {t("saveEdit")}
            </button>
            <button
              type="button"
              disabled={saving}
              onClick={() =>
                setDialog({
                  type: "delete-observation",
                  observation: dialog.observation,
                })
              }
              className="mt-3 w-full rounded-xl border border-red-200 px-4 py-3 font-semibold text-red-700"
            >
              {t("deleteObservation")}
            </button>
          </form>
        </Dialog>
      )}

      {(dialog?.type === "edit-episode-urls" ||
        dialog?.type === "edit-observation-urls") && (
        <Dialog title={t("editLinks")} onClose={closeDialog}>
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
                  setError(healthError(reason, t));
                } finally {
                  setSaving(false);
                }
              })();
            }}
          >
            <HealthLinksInput label={t("links")} value={editUrls} onChange={setEditUrls} />
            {error && <p className="mt-3 text-sm text-red-600">{error}</p>}
            <button type="submit" disabled={saving} className="mt-5 w-full rounded-xl bg-blue-600 px-4 py-3 font-semibold text-white disabled:opacity-50">
              {t("save")}
            </button>
          </form>
        </Dialog>
      )}

      {dialog?.type === "edit-projects" && (
        <Dialog title={t("changeProjectTitle", { name: dialog.episode.name })} onClose={closeDialog}>
          <p className="mb-4 text-sm text-gray-500">
            {t("projectHelp")}
          </p>
          <ProjectTreeSelector
            iniSelectedIds={draft.projectIds}
            onChange={(projectIds) => setDraft({ ...draft, projectIds })}
            placeholder={t("noProject")}
          />
          <p className="mt-2 text-xs text-amber-700">
            {t("projectWarning")}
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
                  healthError(reason, t),
                );
              } finally {
                setSaving(false);
              }
            }}
            className="mt-5 w-full rounded-xl bg-blue-600 px-4 py-3 font-semibold text-white"
          >
            {t("save")}
          </button>
        </Dialog>
      )}

      {dialog?.type === "delete" && (
        <Dialog
          title={t("deleteTitle", { name: dialog.episode.name })}
          onClose={closeDialog}
        >
          <p className="text-sm text-red-700">
            {t("deleteWarning", {
              count: String(
                summaries.find(
                  ({ episode }) => episode.id === dialog.episode.id,
                )?.observationCount ?? observations.length,
              ),
            })}
          </p>
          {error && <p className="mt-3 text-sm text-red-600">{error}</p>}
          <div className="mt-5 flex gap-2">
            <button
              type="button"
              disabled={saving}
              onClick={closeDialog}
              className="flex-1 rounded-xl border border-gray-300 px-4 py-3 font-semibold"
            >
              {t("cancel")}
            </button>
            <button
              type="button"
              disabled={saving}
              onClick={() => void submitDelete(dialog.episode)}
              className="flex-1 rounded-xl bg-red-600 px-4 py-3 font-semibold text-white disabled:opacity-50"
            >
              {saving ? t("deleting") : t("confirmDelete")}
            </button>
          </div>
        </Dialog>
      )}

      {dialog?.type === "delete-observation" && (
        <Dialog
          title={t("deleteObservationTitle")}
          onClose={closeDialog}
        >
          <p className="text-sm text-red-700">
            {t("deleteObservationWarning", {
              time: formatTime(dialog.observation.occurredAt),
            })}
          </p>
          {error && <p className="mt-3 text-sm text-red-600">{error}</p>}
          <div className="mt-5 flex gap-2">
            <button
              type="button"
              disabled={saving}
              onClick={closeDialog}
              className="flex-1 rounded-xl border border-gray-300 px-4 py-3 font-semibold"
            >
              {t("cancel")}
            </button>
            <button
              type="button"
              disabled={saving}
              onClick={() =>
                void submitObservationDelete(dialog.observation)
              }
              className="flex-1 rounded-xl bg-red-600 px-4 py-3 font-semibold text-white disabled:opacity-50"
            >
              {saving ? t("deleting") : t("confirmDelete")}
            </button>
          </div>
        </Dialog>
      )}

      {dialog?.type === "export" && (
        <Dialog title={t("exportTitle", { name: dialog.episode.name })} onClose={closeDialog}>
          <p className="mb-3 text-sm text-amber-700">{t("exportNotBackup")}</p>
          <label className="block text-sm font-medium">
            {t("doctorNote")}
            <textarea
              value={exportDoctorNote}
              onChange={(event) => setExportDoctorNote(event.target.value)}
              className="mt-1 min-h-20 w-full rounded-lg border border-gray-300 px-3 py-2"
              placeholder={t("doctorExample")}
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
            {t("includeProjects")}
          </label>
          <label className="mt-3 flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={includeExportUrls}
              onChange={(event) => setIncludeExportUrls(event.target.checked)}
            />
            {t("includeLinks")}
          </label>
          <p className="mt-1 text-xs text-gray-500">{t("exportLinkNote")}</p>
          <div className="mt-4 flex gap-2">
            <button
              type="button"
              onClick={() => setShowExportPreview(true)}
              className="rounded-lg bg-blue-600 px-3 py-2 text-sm font-semibold text-white"
            >
              {t("preview")}
            </button>
            <button
              type="button"
              onClick={async () => {
                try {
                  await navigator.clipboard.writeText(exportMarkdown);
                  setExportMessage(t("copied"));
                } catch (reason) {
                  setExportMessage(
                    t("copyFailed", { error: reason instanceof Error ? reason.message : String(reason) }),
                  );
                }
              }}
              className="rounded-lg border border-gray-300 px-3 py-2 text-sm"
            >
              {t("copy")}
            </button>
            <button
              type="button"
              onClick={() =>
                downloadHealthMarkdown(dialog.episode, exportMarkdown)
              }
              className="rounded-lg border border-gray-300 px-3 py-2 text-sm"
            >
              {t("download")}
            </button>
            <button
              type="button"
              onClick={closeDialog}
              className="ml-auto rounded-lg border border-gray-300 px-3 py-2 text-sm"
            >
              {t("cancel")}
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
