import { Dexie, type Table } from "dexie";

export interface GlobalSettingItem {
  key: string; // 設定項的唯一鍵
  value?: unknown; // 設定項的值
  updatedAt?: number;
}

export interface LogEntry {
  id: string;
  timestamp: number;
  taskId: string;
  title?: string;
  action?: string;
  category?: string;
  state?: string;
  duration?: number;
  notes?: string;
}

export interface Dashboard {
  taskId: string;
  title?: string;
  source?: string;
  notes?: string;
  url?: string;   // 改成可以是 url, markdown 格式的n個連結 [...](url)xn
  startAt?: number;
  endAt?: number;
  systemStatus?: string;
  totalFocusToday?: number;
  focusTime?: number; // 任務的專注時長 (分鐘)
}

export interface ProjectItem {
  id: string; // 主鍵 e.g. 'proj_health_01' 或 UUID
  name: string; // 專案/分類名稱 e.g. '運動健康'
  parentId?: string | null; // 父專案 ID (根目錄則為 null 或 undefined)
  color?: string; // 可選：用於 UI 標籤顏色/圖示
  sortOrder?: number; // 可選：同階層排序
  updatedAt: number; // 異動時間戳 (利於同步)
}

export interface InboxItem {
  taskId: string;
  title?: string;
  receivedAt?: number;
  updatedAt?: number;
  url?: string;       // 改成可以是 url, markdown 格式的n個連結 [...](url)xn
}

export interface TaskPoolItem {
  taskId: string;
  title?: string;
  status?: string;
  focusTime?: number;
  project?: string;
  spentTodayMins?: number;
  usedTodayCount?: number;
  dailyLimitMins?: number;
  priority?: number;
  lastRunDate?: number;
  totalSpentMins?: number;
  updatedAt?: number;
  note?: string;
  url?: string;           // 改成可以是 url, markdown 格式的n個連結 [...](url)xn
  deadline?: number;
}

export interface ScheduledItem {
  taskId: string;
  title?: string;
  status?: string;
  focusTime?: number;
  cronExpr?: string;
  projectIds?: string[]; // 存放 Project ID 陣列 (e.g. ['proj_exercise', 'proj_personal'])
  remindBefore?: string | number;
  remindAfter?: string | number;
  reminderOffsets?: string | number[];
  callback?: string;
  lastRun?: number;
  note?: string;
  nextRun?: number;
  updatedAt?: number;
  url?: string;         // 改成可以是 url, markdown 格式的n個連結 [...](url)xn
  deadline?: number;
}

export interface IcsSourceItem {
  sourceId: string; // 主鍵, e.g. 'SRC_GOOGLE_WORK'
  name: string; // 日曆名稱
  type: "url" | "file"; // 網址訂閱 或 手動上傳
  url?: string; // 訂閱網址
  color?: string; // UI 標籤顏色 (例如 '#4285F4')
  enabled: boolean; // 是否啟用 (true/false)
  lastSyncedAt?: number; // 上次成功同步時間戳
  updatedAt: number; // 異動時間戳
}

export interface IcsEventItem {
  eventId: string; // 本地主鍵, e.g. 'ICS_xxx'
  sourceId: string; // 關聯 ics_sources.sourceId
  uid: string; // ics 規範原生 UID (用來比對與更新)
  title: string; // 事件標題 (SUMMARY)
  status?: string; // 本地狀態 (WAITING, DONE, IGNORED 等)
  startAt: number; // 開始時間戳 (DTSTART)
  endAt?: number; // 結束時間戳 (DTEND)
  isAllDay: boolean; // 是否為全天事件
  reminderOffsets?: string | number[]; // 提醒的偏移量 (例如提前 10 分鐘)
  projectIds?: string[]; // 存放 Project ID 陣列 (e.g. ['proj_exercise', 'proj_personal'])
  location?: string; // 地點
  description?: string; // 描述 (DESCRIPTION)
  url?: string; // 事件連結 (URL)
  rrule?: string; // 原始 RRULE 規則字串 (若為重複事件)
  rawIcs?: string; // 保留該 VEVENT 區塊的原始 ics 文字
  updatedAt: number;
}

export interface IcsExportConfigItem {
  id: string; // 主鍵, e.g. 'EXP_GOOGLE_WORK'
  name: string; // 匯出設定的名稱
  fileName: string; // 匯出檔案的檔名 (例如 'work_calendar.ics')
  enabled: boolean; // 是否啟用 (true/false)
  description?: string; // 匯出設定的描述

  // 核心過濾條件
  projectIds?: string[]; // 過濾指定的 Project ID 陣列 (e.g. ['proj_exercise', 'proj_personal'])
  includeSubProjects?: boolean; // 是否包含子專案的任務

  // 匯出細節調整
  timeRangeDaysBefore?: number; // 匯出事件的時間範圍，向前多少天 (預設 30)
  timeRangeDaysAfter?: number; // 匯出事件的時間範圍，向後多少天 (預設 90)
  exportPrivateNotes?: boolean; // 是否匯出私人備註 (預設 false)

  // GAS / Supabase 自動發布資訊
  driveFileId?: string; // GAS / Supabase 上的檔案 ID，用於更新舊檔
  url?: string; // GAS / Supabase 上的公開存取 URL
  lastGeneratedAt?: number; // 上次生成的時間戳
  updatedAt?: number; // 最後異動的時間戳
}

export interface SelectionCacheItem {
  taskId: string;
  title?: string;
  score?: number;
  source?: string;
  status?: string;
  totalMinsInPool?: number;
  focusTime?: number; // 任務的專注時長 (分鐘)
  url?: string;       // 改成可以是 url, markdown 格式的n個連結 [...](url)xn
  deadline?: number;
  usedTodayCount?: number;
}

export interface MicroTaskItem {
  taskId: string;
  title?: string;
  status?: string;
  focusTime?: number;
  lastRunDate?: number;
  updatedAt?: number;
  url?: string;       // 改成可以是 url, markdown 格式的n個連結 [...](url)xn  
  deadline?: number;
}

// Tracks whether this queue entry has been (or needs to be) sent to the Android TWA for the given
// target; 'not_applicable' means the user hasn't asked to sync this entry to that target.
export type AlarmSyncState = "not_applicable" | "pending" | "set" | "failed";

export interface AlarmQueueItem {
  id?: number;
  title?: string;
  taskId: string;
  alarmAt: number;
  offsetMinutes: number;
  state: "pending" | "triggered" | "expired" | "dismissed";
  clockState: AlarmSyncState;
  exactState: AlarmSyncState | "forbidden" | "wrong_time";
  dedupeKey: string;
  createdAt: number;
  updatedAt: number;
}

export type ChangeLogStatus = "pending" | "synced" | "failed";

export interface ResourceItem {
  taskId: string;
  title?: string;
  category?: string;
  receivedAt?: number;
  url?: string;       // 改成可以是 url, markdown 格式的n個連結 [...](url)xn
  note?: string;
  updatedAt?: number;
}

export interface ChangeLogEntry {
  id: string;
  clientId?: string;
  table: string;
  recordId: string;
  op: "add" | "update" | "put" | "delete" | "bulkdelete";
  patch?: Record<string, unknown>;
  createdAt: number;
  status: ChangeLogStatus;
  retryCount: number;
  syncedAt: number | null;
  option?: Record<string, unknown>;
}

export interface SyncState {
  key: string;
  value?: unknown;
}

export interface MacroItem {
  taskId: string;
  name: string;
  description?: string;
  commands: string;
  updatedAt?: number;
  createdAt?: number;
}

export type MacroExecutionStatus =
  | "idle"
  | "running"
  | "paused"
  | "failed"
  | "completed"
  | "aborted";

export interface MacroExecution {
  macroId: string;
  status: MacroExecutionStatus;
  commandIndex: number;
  lockOwner?: string;
  lockExpiresAt?: number;
  context?: Record<string, unknown>;
  lastError?: string;
  updatedAt: number;
}

export type EpisodeStatus = "active" | "resolved";

export interface HealthEpisode {
  id: string;
  name: string;
  kind: "health";
  status: EpisodeStatus;
  startedAt: number;
  endedAt?: number;
  createdAt: number;
  updatedAt: number;
  projectIds?: string[];
  urls?: string[];
}

export type HealthTrend = "worse" | "same" | "better" | "resolved";
export type EpisodeStatusTransition = "resolved" | "reopened";

export interface HealthObservation {
  id: string;
  targetType: "episode";
  targetId: string;
  kind: "health";
  occurredAt: number;
  createdAt: number;
  updatedAt: number;
  score?: number;
  trend?: HealthTrend;
  statusTransition?: EpisodeStatusTransition;
  note?: string;
  projectIds?: string[];
  urls?: string[];
}

export type AppLogLevel = "info" | "warn" | "error";

export interface AppLogEntry {
  id: string;
  timestamp: number;
  level: AppLogLevel;
  scope: string;
  message: string;
  payload?: Record<string, unknown>;
}

export class AppDB extends Dexie {
  log!: Table<LogEntry, string>;
  dashboard!: Table<Dashboard, string>;
  inbox!: Table<InboxItem, string>;
  task_pool!: Table<TaskPoolItem, string>;
  scheduled!: Table<ScheduledItem, string>;
  selection_cache!: Table<SelectionCacheItem, string>;
  micro_tasks!: Table<MicroTaskItem, string>;
  alarm_queue!: Table<AlarmQueueItem, number>;
  change_log!: Table<ChangeLogEntry, string>;
  sync_state!: Table<SyncState, string>;
  resource!: Table<ResourceItem, string>;
  macro!: Table<MacroItem, string>;
  macro_execution!: Table<MacroExecution, string>;
  app_log!: Table<AppLogEntry, string>;
  // 🆕 新增 ics 相關 Table 宣告
  ics_sources!: Table<IcsSourceItem, string>;
  ics_events!: Table<IcsEventItem, string>;
  projects!: Table<ProjectItem, string>;
  ics_export_configs!: Table<IcsExportConfigItem, string>;
  global_settings!: Table<GlobalSettingItem, string>;
  episodes!: Table<HealthEpisode, string>;
  observations!: Table<HealthObservation, string>;

  constructor() {
    super("NonBlockingLife");
    this.version(1).stores({
      log: "id, timestamp, taskId, action, state, title",
      dashboard: "taskId, systemStatus",
      inbox: "taskId, receivedAt, title",
      task_pool:
        "taskId, status, project, priority, lastRunDate, title, note, url",
      scheduled: "taskId, status, nextRun, title",
      selection_cache: "taskId, score, source, title",
      micro_tasks: "taskId, status, lastRunDate, title",
      change_log: "id, table, recordId, op, status, createdAt",
      sync_state: "key",
      resource: "taskId, category, receivedAt, title",
    });

    this.version(2)
      .stores({
        log: "id, timestamp, taskId, action, state, title",
        dashboard: "taskId, systemStatus",
        inbox: "taskId, receivedAt, title",
        task_pool:
          "taskId, status, project, priority, lastRunDate, title, note, url",
        scheduled: "taskId, status, nextRun, title",
        selection_cache: "taskId, score, source, title",
        micro_tasks: "taskId, status, lastRunDate, title",
        change_log: "id, table, recordId, op, status, createdAt",
        sync_state: "key",
        resource: "taskId, category, receivedAt, title",
        macro: "taskId, name, updatedAt, createdAt",
        macro_execution: "macroId, status, lockOwner, lockExpiresAt, updatedAt",
        app_log: "id, timestamp, level, scope",
      })
      .upgrade(() => {
        // Reserved for future data backfill if macro-related defaults are needed.
      });

    this.version(3)
      .stores({
        log: "id, timestamp, taskId, action, state, title",
        dashboard: "taskId, systemStatus",
        inbox: "taskId, receivedAt, title",
        task_pool:
          "taskId, status, project, priority, lastRunDate, title, note, url",
        scheduled: "taskId, status, nextRun, title",
        selection_cache: "taskId, score, source, title",
        micro_tasks: "taskId, status, lastRunDate, title",
        alarm_queue:
          "++id, taskId, alarmAt, dedupeKey, state, createdAt, updatedAt",
        change_log: "id, table, recordId, op, status, createdAt",
        sync_state: "key",
        resource: "taskId, category, receivedAt, title",
        macro: "taskId, name, updatedAt, createdAt",
        macro_execution: "macroId, status, lockOwner, lockExpiresAt, updatedAt",
        app_log: "id, timestamp, level, scope",
      })
      .upgrade(() => {
        // Reserved for future alarm queue data backfill.
      });

    this.version(4)
      .stores({
        log: "id, timestamp, taskId, action, state, title",
        dashboard: "taskId, systemStatus",
        inbox: "taskId, receivedAt, title",
        task_pool:
          "taskId, status, project, priority, lastRunDate, title, note, url",
        scheduled: "taskId, status, nextRun, title, reminderOffsets",
        selection_cache: "taskId, score, source, title",
        micro_tasks: "taskId, status, lastRunDate, title",
        alarm_queue:
          "++id, taskId, alarmAt, dedupeKey, state, clockState, exactState, createdAt, updatedAt",
        change_log: "id, table, recordId, op, status, createdAt",
        sync_state: "key",
        resource: "taskId, category, receivedAt, title",
        macro: "taskId, name, updatedAt, createdAt",
        macro_execution: "macroId, status, lockOwner, lockExpiresAt, updatedAt",
        app_log: "id, timestamp, level, scope",
      })
      .upgrade((tx) => {
        // Pre-existing rows predate the TWA clock/exact-alarm sync feature, so nothing was ever sent.
        return tx
          .table("alarm_queue")
          .toCollection()
          .modify((item) => {
            item.clockState = item.clockState ?? "not_applicable";
            item.exactState = item.exactState ?? "not_applicable";
          });
      });

    this.version(5)
      .stores({
        log: "id, timestamp, taskId, action, state, title",
        dashboard: "taskId, systemStatus",
        inbox: "taskId, receivedAt, title",
        task_pool:
          "taskId, status, project, priority, lastRunDate, title, note, url",
        scheduled: "taskId, status, nextRun, title, reminderOffsets",
        selection_cache: "taskId, score, source, title",
        micro_tasks: "taskId, status, lastRunDate, title",
        alarm_queue:
          "++id, taskId, alarmAt, dedupeKey, state, clockState, exactState, createdAt, updatedAt",
        change_log: "id, table, recordId, op, status, createdAt",
        sync_state: "key",
        resource: "taskId, category, receivedAt, title",
        macro: "taskId, name, updatedAt, createdAt",
        macro_execution: "macroId, status, lockOwner, lockExpiresAt, updatedAt",
        app_log: "id, timestamp, level, scope",
        // 🆕 新增 ics 相關資料表
        ics_sources: "sourceId, enabled, updatedAt",
        ics_events: "eventId, sourceId, uid, startAt, [sourceId+uid]",
      })
      .upgrade(() => {
        // Reserved for future ics data backfill.
      });

    this.version(6)
      .stores({
        log: "id, timestamp, taskId, action, state, title",
        dashboard: "taskId, systemStatus",
        inbox: "taskId, receivedAt, title",
        task_pool:
          "taskId, status, project, priority, lastRunDate, title, note, url",
        scheduled: "taskId, status, nextRun, title, reminderOffsets",
        selection_cache: "taskId, score, source, title",
        micro_tasks: "taskId, status, lastRunDate, title",
        alarm_queue:
          "++id, taskId, alarmAt, dedupeKey, state, clockState, exactState, createdAt, updatedAt",
        change_log: "id, table, recordId, op, status, createdAt",
        sync_state: "key",
        resource: "taskId, category, receivedAt, title",
        macro: "taskId, name, updatedAt, createdAt",
        macro_execution: "macroId, status, lockOwner, lockExpiresAt, updatedAt",
        app_log: "id, timestamp, level, scope",
        // 🆕 新增 ics 相關資料表
        ics_sources: "sourceId, enabled, updatedAt",
        ics_events: "eventId, sourceId, title, uid, startAt, [sourceId+uid]",
        projects: "id, name, parentId, updatedAt",
      })
      .upgrade(() => {
        // Reserved for future ics data backfill.
      });

    this.version(7)
      .stores({
        log: "id, timestamp, taskId, action, state, title",
        dashboard: "taskId, systemStatus",
        inbox: "taskId, receivedAt, title",
        task_pool:
          "taskId, status, project, priority, lastRunDate, title, note, url",
        scheduled: "taskId, status, nextRun, title, reminderOffsets",
        selection_cache: "taskId, score, source, title",
        micro_tasks: "taskId, status, lastRunDate, title",
        alarm_queue:
          "++id, taskId, alarmAt, dedupeKey, state, clockState, exactState, createdAt, updatedAt",
        change_log: "id, table, recordId, op, status, createdAt",
        sync_state: "key",
        resource: "taskId, category, receivedAt, title",
        macro: "taskId, name, updatedAt, createdAt",
        macro_execution: "macroId, status, lockOwner, lockExpiresAt, updatedAt",
        app_log: "id, timestamp, level, scope",
        // 🆕 新增 ics 相關資料表
        ics_sources: "sourceId, enabled, updatedAt",
        ics_events: "eventId, sourceId, title, uid, startAt, [sourceId+uid]",
        projects: "id, name, parentId, updatedAt",
        ics_export_configs:
          "id, timeRangeDaysBefore, timeRangeDaysAfter, exportPrivateNotes, driveFileId, url, lastGeneratedAt, updatedAt",
        global_settings: "key, value, updatedAt",
      })
      .upgrade(() => {
        // Reserved for future ics data backfill.
      });

    this.version(8).stores({
      log: "id, timestamp, taskId, action, state, title",
      dashboard: "taskId, systemStatus",
      inbox: "taskId, receivedAt, title",
      task_pool:
        "taskId, status, project, priority, lastRunDate, title, note, url",
      scheduled: "taskId, status, nextRun, title, reminderOffsets",
      selection_cache: "taskId, score, source, title",
      micro_tasks: "taskId, status, lastRunDate, title",
      alarm_queue:
        "++id, taskId, alarmAt, dedupeKey, state, clockState, exactState, createdAt, updatedAt",
      change_log: "id, table, recordId, op, status, createdAt",
      sync_state: "key",
      resource: "taskId, category, receivedAt, title",
      macro: "taskId, name, updatedAt, createdAt",
      macro_execution: "macroId, status, lockOwner, lockExpiresAt, updatedAt",
      app_log: "id, timestamp, level, scope",
      ics_sources: "sourceId, enabled, updatedAt",
      ics_events: "eventId, sourceId, title, uid, startAt, [sourceId+uid]",
      projects: "id, name, parentId, updatedAt",
      ics_export_configs:
        "id, timeRangeDaysBefore, timeRangeDaysAfter, exportPrivateNotes, driveFileId, url, lastGeneratedAt, updatedAt",
      global_settings: "key, value, updatedAt",
      episodes: "id, status, name, startedAt, endedAt, updatedAt",
      observations:
        "id, targetId, kind, occurredAt, createdAt, [targetType+targetId], [targetId+occurredAt]",
    });
  }
}

export const db = new AppDB();

export const TASK_PREFIX = {
  task_pool: "T",
  micro_tasks: "t",
  scheduled: "S",
  resource: "R",
  ics_events: "ICS_",
  ics_export_configs: "IEC_",
};

export const LOG_ID_PREFIX = "log";
