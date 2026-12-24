// English — this is the reference/base translation.
// All other language files must satisfy Record<keyof typeof en, string>.
export const en = {
  // ── EditDialog ────────────────────────────────────────────────
  "dialog.cancel": "Cancel",
  "dialog.save": "Save",
  "dialog.saving": "Saving...",
  "dialog.saveFailed": "Save failed",
  "dialog.select": "Select", // prefix used as "Select {label}"

  // ── Toolbar / status ─────────────────────────────────────────
  "candidates.refresh": "Refresh",
  "candidates.refreshing": "Refreshing...",
  "candidates.interrupt": "Interrupt",
  "candidates.help": "Help",
  "candidates.count": "{n} candidates",
  "candidates.loading": "Loading...",
  "candidates.empty": "No candidates. Click Refresh to load.",
  "candidates.warnAlreadyRunning": "Please end the current task first.",
  "candidates.justInterrupt":
    "No task is currently running. Click OK to enter interrupt mode.",
  "candidates.interruptATask":
    "Do you want to interrupt the current task and start a new one? Click OK to interrupt, or Cancel to stay.",

  // ── Column headers ───────────────────────────────────────────
  "col.taskId": "Task ID",
  "col.title": "Title",
  "col.score": "Score",
  "col.source": "Source",
  "col.unknown": "Unknown",

  // ── Deadline / count badges ───────────────────────────────────
  "badge.overdue": "{n}d overdue",
  "badge.dueToday": "Due today",
  "badge.dueDays": "In {n}d",
  "badge.todayCount": "{n}x today",

  // ── Conflict warning ──────────────────────────────────────────
  "conflict.warning": "{n} scheduled task(s) past deadline",
  "conflict.hint": "(click to edit)",

  // ── End Task dialog ───────────────────────────────────────────
  "endTask.title": "End Task",
  "endTask.nowRunning": "Now running: ",
  "endTask.elapsed": "Elapsed: {time}",
  "endTask.noteLabel": "End note (optional)",
  "endTask.notePlaceholder": "Enter end note...",
  "endTask.confirmBtn": "End Task",
  "endTask.noTask": "No task in progress",
  "endTask.jumpToSource": "Jump to source item after ending",

  // ── Start Task dialog ─────────────────────────────────────────
  "startTask.title": "Start Task",
  "startTask.taskId": "Task ID",
  "startTask.taskTitle": "Title",
  "startTask.noteLabel": "Note (optional)",
  "stopWarning.title": "Pause and check your direction",
  "stopWarning.loading": "Loading reminders...",
  "stopWarning.description": "\"{task}\" is currently a low-score ⛔ item. Before continuing, remember the direction that matters to you.",
  "stopWarning.goalLabel": "The direction I want to move toward",
  "stopWarning.goalEmpty": "Who do you want to become? What do you truly want to make time for? Select 🖋️ to write your direction.",
  "stopWarning.noteLabel": "Reminder for this item",
  "stopWarning.noteEmpty": "What might continuing now take away? Select 🖋️ to leave a note for your future self.",
  "stopWarning.noteUnavailable": "This item type does not currently have an editable note.",
  "stopWarning.editBtn": "Edit reminder",
  "stopWarning.cancelBtn": "Cancel",
  "stopWarning.saveBtn": "Save reminders only",
  "stopWarning.continueBtn": "Continue anyway",
  "stopWarning.loadError": "Could not load reminders. Please try again.",
  "stopWarning.saveError": "Could not save reminders. Please try again.",
  "startTask.notePlaceholder": "Enter start note...",
  "startTask.cancelBtn": "Cancel",
  "startTask.logOnlyBtn": "Log only",
  "startTask.confirmBtn": "Start Task",

  // ── Log-only (record) dialog ──────────────────────────────────
  "recordOnly.title": "Log Event Only",
  "recordOnly.task": "Task",
  "recordOnly.durationLabel": "Duration (min, optional)",
  "recordOnly.noteLabel": "Note (optional)",
  "recordOnly.backBtn": "Back",
  "recordOnly.confirmBtn": "Confirm",

  // ── SyncStatus ────────────────────────────────────────────────
  "sync.cancel": "Cancel",
  "sync.confirmRestore": "Confirm Restore",
  "sync.confirmRestoreWithLog": "Confirm Restore (+ Log)",

  // ── TableCard ────────────────────────────────────────────────
  "tableCard.edit": "Edit",
  "tableCard.delete": "Delete",
  "tableCard.noDelete": "Cannot Delete",
  "tableCard.openLink": "Open Link",
  "tableCard.swipeDeleteConfirm": "Swipe left again to confirm delete",
  "tableCard.confirmDelete": "Confirm Delete",

  // ── SetupWizard alerts ───────────────────────────────────────
  "setup.invalidGasUrl": "Please enter a valid GAS Web App URL",
  "setup.invalidSupabaseUrlKey": "Please enter a valid Supabase URL and API key copied from the .env",
  "setup.connectFailed":
    "Connection failed, please check whether the URL is correct",
  "setup.codeCopied":
    "Apps Script code has been copied to clipboard. Please open the Apps Script editor in Google Sheets and paste it.",

  // ── Table pages (common) ─────────────────────────────────────
  "table.help": "Help",
  "table.open": "Open",
  "table.loading": "Loading...",
  "table.add": "+ Add",
  "table.noItemsYet": "No items yet.",
  "table.noMatchingItems": "No matching items.",
  "table.empty": "(empty)",
  "table.notSet": "(not set)",
  "table.notRun": "(not run yet)",
  "table.quickStart": "Start Now",
  "table.quickSwitch": "Interrupt + Start",

  // ── Table card labels ────────────────────────────────────────
  "card.receivedAt": "Received At",
  "card.lastRun": "Last Run",
  "card.focusTime": "Focus Time",
  "card.status": "Status",
  "card.priority": "Priority",
  "card.dailyLimit": "Daily Limit",
  "card.spentToday": "Spent Today",
  "card.cron": "Cron",
  "card.nextRun": "Next Run",
  "card.category": "Category",
  "card.received": "Received",
  "card.note": "Note",
  "card.default30Mins": "(default 30)",
  "card.default30MinsUnit": "{n} mins",
  "card.untitled": "(Untitled)",
  "card.noCategory": "(No category)",
  "card.noDate": "(No date)",
  "card.noNote": "(No note)",
  "card.sourceName": "Source Name",

  // ── Inbox ────────────────────────────────────────────────────
  "table.inbox.subtitle": "Capture ideas and todos",
  "table.inbox.empty": "No items yet.",
  "table.inbox.editTitle": "Edit Inbox Item",
  "table.inbox.titlePlaceholder": "Enter task title",
  "table.inbox.movePlaceholder": "Move...",
  "table.inbox.helpTitle": "Inbox Guide",
  "table.inbox.movedTo": "Moved to {target}",
  "table.inbox.moveRestored": "Move restored",
  "table.inbox.undoFailed": "Undo failed: {msg}",
  "table.inbox.moveFailed": "Move failed: {msg}",
  // column headers
  "table.inbox.col.taskId": "Task ID",
  "table.inbox.col.title": "Title",
  "table.inbox.col.receivedAt": "Received At",
  "table.inbox.col.url": "URL",
  "table.url.hint": "Enter one URL, or one [label](URL) per line. Multiple links will be offered for selection.",
  "table.url.placeholder": "URL or [label](URL)",
  "table.inbox.col.actions": "Actions",
  "table.inbox.col.delete": "Delete",
  // EditDialog field labels
  "table.inbox.field.title": "Title",

  "tour.installIphoneShortcuts.title": "Install iPhone Shortcuts",
  "tour.installIphoneShortcuts.description":
    "Install iPhone Shortcuts (Learn how to install iPhone shortcuts.)",
  "tour.installIphoneShortcuts.step1.title": "Open the guide",
  "tour.installIphoneShortcuts.step1.content":
    "Tap the guide tab to access the installation instructions.",
  "tour.installIphoneShortcuts.step2.title": "Download the shortcuts",
  "tour.installIphoneShortcuts.step2.content":
    "Tap the download button to get the iPhone shortcuts.",

  "tour.turnOnNotification.title": "Turn On Notifications",
  "tour.turnOnNotification.description": "Learn how to turn on notifications.",
  "tour.turnOnNotification.step1.title": "Turn on notifications (Open the Guide page)",
  "tour.turnOnNotification.step1.content": "Tap the Guide tab to view the instructions.",
  "tour.turnOnNotification.step2.title": "Allow notifications",
  "tour.turnOnNotification.step2.content": "Select allow notifications so that you can receive system notifications when tasks start or complete.",

  "tour.changeFontSize.title": "Change Font Size",
  "tour.changeFontSize.description": "Learn how to change the font size.",
  "tour.changeFontSize.step1.title": "Change font size (Open the menu)",
  "tour.changeFontSize.step1.content":
    "Tap the top-right menu button to reveal the app shortcuts.",
  "tour.changeFontSize.step4.title": "Rescale the font size",
  "tour.changeFontSize.step4.content":
    "Use the slider to adjust the font size to your preference.",

  "tour.tourReplay.title": "Replay Tour",
  "tour.tourReplay.description": "Learn how to replay tours.",
  "tour.tourReplay.step1.title": "(Replay Tour) Open the menu",
  "tour.tourReplay.step1.content":
    "Tap the top-right menu button to reveal the app shortcuts.",
  "tour.tourReplay.step2.title": "Open the more actions menu",
  "tour.tourReplay.step2.content":
    "Tap the more button to reach the settings area.",
  "tour.tourReplay.step3.title": "Open Settings",
  "tour.tourReplay.step3.content":
    "Switch to Settings to review the local preferences for tours.",
  "tour.tourReplay.step4.title": "Open Tours",
  "tour.tourReplay.step4.content":
    "Select the Tours option to see the list of available tours. Click their button to start the tour again.",

  "tour.inboxNewTask.title": "Create a task in Inbox",
  "tour.inboxNewTask.description":
    "Learn the basics of adding and saving an Inbox task.",
  "tour.inboxNewTask.step1.title": "Add a task",
  "tour.inboxNewTask.step1.content": "Tap the add button to create a new task.",
  "tour.inboxNewTask.step2.title": "Enter a title",
  "tour.inboxNewTask.step2.content": "Type a title for the task in the editor.",
  "tour.inboxNewTask.step3.title": "Save the task",
  "tour.inboxNewTask.step3.content": "Tap save to finish creating the task.",
  "tour.androidTimerSetup.title": "Set up Android timer automation",
  "tour.androidTimerSetup.description":
    "Learn how to switch Android timer behavior to the automatic set-timer flow.",
  "tour.androidTimerSetup.step1.title": "(Timer Setup) Open the menu",
  "tour.androidTimerSetup.step1.content":
    "Tap the top-right menu button to reveal the app shortcuts.",
  "tour.androidTimerSetup.step2.title": "Open the more actions menu",
  "tour.androidTimerSetup.step2.content":
    "Tap the more button to reach the settings area.",
  "tour.androidTimerSetup.step3.title": "Open Settings",
  "tour.androidTimerSetup.step3.content":
    "Switch to Settings to review the local preferences for timer behavior.",
  "tour.androidTimerSetup.step4.title": "Choose set-timer",
  "tour.androidTimerSetup.step4.content":
    "Select the set-timer option so Android can launch the timer automatically.",
  "tour.androidTimerSetup.step5.title": "Open Candidates",
  "tour.androidTimerSetup.step5.content":
    "Go to Candidates to see where automatic timer starts will be applied.",
  "tour.androidTimerSetup.step6.title": "Automatic timer is ready",
  "tour.androidTimerSetup.step6.content":
    "From now on, any confirmed task can trigger the timer automatically.",

  "tour.setReminderOffset.title": "Set reminder offset",
  "tour.setReminderOffset.description":
    "Learn how to set the reminder offset for tasks.",
  "tour.setReminderOffset.step1.title":
    "Set reminder offset (Open Scheduled tab)\n For instance, you can use the system alarm to remind you before and after a meeting no matter if this app is running or not.",
  "tour.setReminderOffset.step1.content":
    "Tap the Scheduled tab to view your scheduled tasks.",
  "tour.setReminderOffset.step2.title": "More options",
  "tour.setReminderOffset.step2.content":
    "Click this button to access more options.",
  "tour.setReminderOffset.step3.title": "Check ⏰ reminder",
  "tour.setReminderOffset.step3.content":
    "Check the ⏰ reminder option to enable reminder offset for this task.",
  "tour.setReminderOffset.step4.title": "Confirm reminder type",
  "tour.setReminderOffset.step4.content":
    "Only if you have enabled one of the reminder types will the reminder offset be applicable for each scheduled task.",
  "tour.setReminderOffset.step5.title": "Add a scheduled task",
  "tour.setReminderOffset.step5.content":
    "Tap the add button to create a new scheduled task. You can set the reminder offset in the task settings.",
  "tour.setReminderOffset.step6.title": "Set reminder offset",
  "tour.setReminderOffset.step6.content":
    'Enter the reminder offset time here, and the system will remind you in advance according to this setting. \n d, h, m represent days, hours, and minutes respectively. \n You can set multiple offsets at once using "," and even use negative numbers. For testing, enter "1m,-1m" to set alarms 1 minute before and 1 minute after the task.',
  "tour.setReminderOffset.step7.title": "Setting next run time",
  "tour.setReminderOffset.step7.content":
    "This value is the scheduled time for this task. The alarm will be set by subtracting the reminder offset from this time.\n\rFor testing, please enter the current time plus 3 minutes, so that an alarm will be set before and after the task.\n\rFor example, if the scheduled time is 10:00 and the reminder offset is 5 minutes, the alarm will be set at 9:55. If the reminder offset is -5 minutes, the alarm will be set at 10:05.",
  "tour.setReminderOffset.step8.title": "Save the task",
  "tour.setReminderOffset.step8.content":
    "The reminder offset setting is now complete. The system will set these alarms the next time you open this app, or you can also press the button to set them immediately.",
  "tour.setReminderOffset.showAlarms.title": "View Alarms",
  "tour.setReminderOffset.showAlarms.content":
    "Click this button to view the alarms set for your scheduled tasks.",
  "tour.setReminderOffset.updateAlarms.title":
    "Update Alarms(Every time you wake up this app, it updates automatically)",
  "tour.setReminderOffset.updateAlarms.content":
    "Click this button to update the alarms for your scheduled tasks right now. Otherwise, it will automatically update the next time you wake up this app.",

  // ── ICS Sources ──────────────────────────────────────────────
  "tour.setIcsSources.title": "Set ICS Sources",
  "tour.setIcsSources.description":
    "Learn how to set ICS sources for tasks.\r\nAfter importing ICS sources, the system will automatically add the schedules within them to your schedule management.",
  "tour.setIcsSources.step1.title": "Set ICS Sources (Open Scheduled tab)",
  "tour.setIcsSources.step1.content":
    "Tap the Scheduled tab to view your scheduled tasks.",
  "tour.setIcsSources.step2.title": "More Options",
  "tour.setIcsSources.step2.content": "Tap this button to enter more options.",
  "tour.setIcsSources.step3.title": "Open ICS Source Management",
  "tour.setIcsSources.step3.content":
    "Tap this button to manage your ICS sources.",
  "tour.setIcsSources.step4.title": "Add ICS Source",
  "tour.setIcsSources.step4.content":
    "Tap this button to add a new ICS source. Android users, please tap the URL button.",
  "tour.setIcsSources.step5.title": "Select a Color",
  "tour.setIcsSources.step5.content":
    "Choose a color for your ICS source to make it easier to identify in the schedule.",
  "tour.setIcsSources.step6.title": "Enter Source Name",
  "tour.setIcsSources.step6.content":
    "Enter a name for your ICS source to make it easier to identify in the schedule.",
  "tour.setIcsSources.step7.title": "Enter Source URL",
  "tour.setIcsSources.step7.content":
    'Enter the URL for your ICS source so that the system can correctly fetch the schedule information. (For testing, you can search on Google for something like "2026 holiday ics". If importing a file, this field can be left blank)',
  "tour.setIcsSources.step8.title": "Save or Update ICS Source",
  "tour.setIcsSources.step8.content":
    "Tap this button to save or update your ICS source.",

  "tour.monthDayView.title": "Month/Day View",
  "tour.monthDayView.description":
    "Learn how to switch between the month view and the day view, and view your scheduled tasks.",
  "tour.monthDayView.step1.title": "Month/Day View (Open Scheduled tab)",
  "tour.monthDayView.step1.content":
    "Tap the Scheduled tab to view your scheduled tasks.",
  "tour.monthDayView.step2.title": "More Options",
  "tour.monthDayView.step2.content": "Tap this button to enter more options.",
  "tour.monthDayView.step3.title": "Month View",
  "tour.monthDayView.step3.content":
    "Tap this button to switch to the month view.",
  "tour.monthDayView.step4.title": "Add Schedule",
  "tour.monthDayView.step4.content":
    "Tap this button to add a new scheduled task.",
  "tour.monthDayView.step5.title": "Save Schedule",
  "tour.monthDayView.step5.content":
    "For demonstration, we will save it directly. Tap this button to save your scheduled task.",
  "tour.monthDayView.step6.title": "Month View Header",
  "tour.monthDayView.step6.content":
    "This is the header area of the month view. You can see how many scheduled tasks there are this month, switch the year and month, jump back to this month, and add new tasks.",
  "tour.monthDayView.step7.title": "Month/Day Cells",
  "tour.monthDayView.step7.content":
    "These are the date cells in the month view. Tap them to jump to the day view of that date.",
  "tour.monthDayView.step8.title": "Day View Header",
  "tour.monthDayView.step8.content":
    "This is the header area of the day view. You can see the scheduled tasks for the day and switch to other dates.",
  "tour.monthDayView.step9.title": "Day View Content",
  "tour.monthDayView.step9.content":
    "This is the content area of the day view. If it is a schedule, they can be edited and deleted. ICS schedule events from other apps can only be viewed.",

  "tour.supabaseConnection.title": "Supabase Connection",
  "tour.supabaseConnection.description": "Learn how to connect Supabase to sync your scheduled data.",
  "tour.supabaseConnection.step1.title": "Supabase Connection (Open Menu)",
  "tour.supabaseConnection.step1.content": "Tap the menu button to open the app menu.",
  "tour.supabaseConnection.step2.title": "Show Sync Status and Switch to Tutorial",
  "tour.supabaseConnection.step2.content": "If you don't see the **Setting** button, press ⚙️, and it will appear in the sync status area. \n\rThen, press the button to switch to the tutorial page to learn how to complete the setup.",
  "tour.supabaseConnection.step3.title": "Tap **Setting**",
  "tour.supabaseConnection.step3.content": "When the setup is not completed, tapping **Setting** will trigger the tutorial.",
  "tour.supabaseConnection.step4.title": "Tap YouTube Tutorial",
  "tour.supabaseConnection.step4.content": "Please watch this YouTube tutorial with Chinese and English subtitles and follow along. In principle, just follow this tutorial page step by step on Supabase and this app, regardless of the platform.",

  "table.inbox.field.receivedAt": "Received At",
  "table.inbox.field.url": "URL",

  // ── Micro Tasks ──────────────────────────────────────────────
  "table.micro.subtitle": "Finish small tasks quickly",
  "table.micro.searchPlaceholder": "Search Title, URL...",
  "table.micro.hideDone": "Hide Done",
  "table.micro.editTitle": "Edit Micro Task",
  "table.micro.titlePlaceholder": "Enter task title",
  "table.micro.helpTitle": "Micro Tasks Guide",
  // column headers
  "table.micro.col.taskId": "Task ID",
  "table.micro.col.title": "Title",
  "table.micro.col.status": "Status",
  "table.micro.col.focusTime": "Focus Time",
  "table.micro.col.url": "URL",
  "table.micro.col.deadline": "Deadline",
  "table.micro.col.actions": "Actions",
  "table.micro.col.delete": "Delete",
  // EditDialog field labels
  "table.micro.field.title": "Title",
  "table.micro.field.status": "Status",
  "table.micro.field.focusTime": "Focus Time (mins)",
  "table.micro.field.lastRun": "Last Run",
  "table.micro.field.url": "URL",
  "table.micro.field.deadline": "Deadline",

  // ── Resources ────────────────────────────────────────────────
  "table.resource.subtitle": "External reference resources",
  "table.resource.searchPlaceholder": "Search Title, Category, Note, URL...",
  "table.resource.editTitle": "Edit Resource",
  "table.resource.titlePlaceholder": "Enter resource title",
  "table.resource.categoryPlaceholder": "e.g., Tutorial, Reference",
  "table.resource.notePlaceholder": "Add notes",
  "table.resource.helpTitle": "Resources Guide",
  "table.resource.empty": "No resources yet.",
  "table.resource.noMatch": "No matching resources.",
  // column headers
  "table.resource.col.resourceId": "Resource ID",
  "table.resource.col.title": "Title",
  "table.resource.col.category": "Category",
  "table.resource.col.received": "Received",
  "table.resource.col.note": "Note",
  "table.resource.col.url": "URL",
  "table.resource.col.actions": "Actions",
  "table.resource.col.delete": "Delete",
  // EditDialog field labels
  "table.resource.field.title": "Title",
  "table.resource.field.category": "Category",
  "table.resource.field.receivedAt": "Received At",
  "table.resource.field.url": "URL",
  "table.resource.field.note": "Note",

  // ── Task Pool ────────────────────────────────────────────────
  "table.taskPool.subtitle": "Task priority and time management",
  "table.taskPool.searchPlaceholder": "Search Title, Note, Project, URL...",
  "table.taskPool.hideDone": "Hide Done",
  "table.taskPool.editTitle": "Edit Task Pool Item",
  "table.taskPool.titlePlaceholder": "Enter task title",
  "table.taskPool.helpTitle": "Task Pool Guide",
  // column headers
  "table.taskPool.col.taskId": "Task ID",
  "table.taskPool.col.title": "Title",
  "table.taskPool.col.status": "Status",
  "table.taskPool.col.focusTime": "Focus Time",
  "table.taskPool.col.project": "Project",
  "table.taskPool.col.priority": "Priority",
  "table.taskPool.col.dailyLimit": "Daily Limit",
  "table.taskPool.col.spentToday": "Spent Today",
  "table.taskPool.col.lastRun": "Last Run",
  "table.taskPool.col.note": "Note",
  "table.taskPool.col.url": "URL",
  "table.taskPool.col.deadline": "Deadline",
  "table.taskPool.col.actions": "Actions",
  "table.taskPool.col.delete": "Delete",
  // EditDialog field labels
  "table.taskPool.field.title": "Title",
  "table.taskPool.field.status": "Status",
  "table.taskPool.field.project": "Project",
  "table.taskPool.field.focusTime": "Focus Time (mins)",
  "table.taskPool.field.priority": "Priority",
  "table.taskPool.field.dailyLimit": "Daily Limit (mins)",
  "table.taskPool.field.spentToday": "Spent Today (mins)",
  "table.taskPool.field.lastRun": "Last Run",
  "table.taskPool.field.note": "Note",
  "table.taskPool.field.url": "URL",
  "table.taskPool.field.deadline": "Deadline",
  "table.taskPool.defaultTask1":
    "⛔ Anger more than 10 times and more than 10 minutes",
  "table.taskPool.defaultTask2": "⛔ Entertainment not exceeding 30 minutes",
  "table.taskPool.defaultTask3":
    "🟢 Try to find points of gratitude in unacceptable situations and express gratitude at least 3 times",

  // ── Scheduled ────────────────────────────────────────────────
  "table.scheduled.subtitle": "Recurring task settings",
  "table.scheduled.searchPlaceholder": "Search Title, Note, Callback, URL...",
  "table.scheduled.hideDone": "Hide Done",
  "table.scheduled.searchMode": "Search Mode",
  "table.scheduled.editTitle": "Edit Scheduled Task",
  "table.scheduled.titlePlaceholder": "Enter task title",
  "table.scheduled.cronPlaceholder": "e.g., 0 9 * * *",
  "table.scheduled.helpTitle": "Scheduled Guide",
  "table.scheduled.cronHeader": "Cron (min hour day month week)",
  "table.scheduled.previewTitle": "Upcoming Runs Preview",
  "table.scheduled.previewButton": "Preview",
  "table.scheduled.previewEmpty":
    "Unable to calculate upcoming runs. Please check the cron expression.",
  "table.scheduled.previewCount": "Next {n} run(s)",
  "table.scheduled.nextRunConfirm":
    "The cron expression predicts a different next run time. Update nextRun to {predicted}?\nCurrent: {current}",
  "table.scheduled.cronMinute": "Minute",
  "table.scheduled.cronHour": "Hour",
  "table.scheduled.cronDay": "Day",
  "table.scheduled.cronMonth": "Month",
  "table.scheduled.cronWeekday": "Weekday",
  // column headers
  "table.scheduled.col.taskId": "Task ID",
  "table.scheduled.col.sourceName": "Source Name",
  "table.scheduled.col.title": "Title",
  "table.scheduled.col.status": "Status",
  "table.scheduled.col.focusTime": "Focus Time",
  "table.scheduled.col.reminderOffsets": "Alarm Offsets",
  "table.scheduled.col.remindBefore": "Remind Before",
  "table.scheduled.col.remindAfter": "Remind After",
  "table.scheduled.col.callback": "Callback",
  "table.scheduled.col.note": "Note",
  "table.scheduled.col.url": "URL",
  "table.scheduled.col.deadline": "Deadline",
  "table.scheduled.col.nextRun": "Next Run",
  "table.scheduled.col.actions": "Actions",
  "table.scheduled.col.delete": "Delete",
  // EditDialog field labels
  "table.scheduled.field.title": "Title",
  "table.scheduled.field.status": "Status",
  "table.scheduled.field.cronExpr": "Cron Expression",
  "table.scheduled.field.focusTime": "Focus Time (mins)",
  "table.scheduled.field.reminderOffsets": "Alarm Offsets (e.g. 1d,2h,30m)",
  "table.scheduled.field.remindBefore": "Remind Before",
  "table.scheduled.field.remindAfter": "Remind After",
  "table.scheduled.field.callback": "Callback",
  "table.scheduled.field.lastRun": "Last Run",
  "table.scheduled.field.nextRun": "Next Run",
  "table.scheduled.field.note": "Note",
  "table.scheduled.field.url": "URL",
  "table.scheduled.field.deadline": "Deadline",
  "table.scheduled.field.projectIds": "Project",
  // sort options
  "table.scheduled.sortLabel": "Sort By",
  "table.scheduled.sort.none": "Default",
  "table.scheduled.sort.lastRunAsc": "Oldest processed",
  "table.scheduled.sort.lastRunDesc": "Most recently processed",
  "table.scheduled.sort.nextRunAsc": "Earliest to be processed",
  "table.scheduled.sort.nextRunDesc": "Latest to be processed",

  "table.scheduled.alarmSyncTargetsLabel": "Setting Alarm Targets",
  "table.scheduled.icsSourceManagementLabel": "Manage ICS",
  "table.scheduled.icsSourceManagementBtn": "Open ICS Source Management",
  "table.scheduled.icsExportConfigBtn": "Open ICS Export Config",

  // ── Log ──────────────────────────────────────────────────────
  "table.log.confirmClear":
    "Are you sure you want to clear all change_log records related to Log?",
  "table.log.clearedCount": "Cleared {count} Log change_log records",
  "table.log.clearFailed": "Clear failed, please check console",
  "table.log.dayOption": "{n} day(s)",
  "table.log.total": "{n} records",
  "table.log.clearing": "Clearing...",
  "table.log.clearBtn": "Clear Log ChangeLog",
  "table.log.recent": "Recent:",
  "table.log.search": "Search:",
  "table.log.searchPlaceholder": "Title, task ID, action, notes...",
  "table.log.clearSearch": "Clear search",
  "table.log.empty": "No records",
  // column headers
  "table.log.col.time": "Time",
  "table.log.col.taskId": "Task ID",
  "table.log.col.title": "Title",
  "table.log.col.action": "Action",
  "table.log.col.source": "Source",
  "table.log.col.duration": "Duration (m)",
  "table.log.col.notes": "Notes",

  // ── candidateUtils ───────────────────────────────────────────
  "task.unnamed": "Unnamed Task",
  "task.unnamedScheduled": "Unnamed Schedule",
  "task.unnamedMicro": "Unnamed Micro Task",
  "task.remainingQuota": "(Remaining: {mins}m)",
  "task.overdue": "Overdue ",
  "task.timeRemaining": "In",
  "time.hoursMinutes": "{h}h {m}min",
  "time.minutesOnly": "{m}min",
  "time.hoursOnly": "{h}h",
  "time.rightNow": "Right Now",

  // ── InterruptConfirmDialog ────────────────────────────────────
  "interrupt.confirm.title": "What would you like to do?",
  "interrupt.confirm.cancel": "Cancel",
  "interrupt.confirm.immediate": "Interrupt Now",
  "interrupt.confirm.notify": "Interrupt task notification for ⚡{task}⚡",
  "interrupt.confirm.search": "Search & Switch Task",

  // ── TaskSearchDialog ──────────────────────────────────────────
  "taskSearch.title": "Search & Switch Task",
  "taskSearch.placeholder": "Search by title (Regex supported)...",
  "taskSearch.invalidRegex": "Invalid regular expression",
  "taskSearch.noResults": "No matching tasks found",
  "taskSearch.editBtn": "Edit",
  "taskSearch.runBtn": "Run",
  "taskSearch.addTo": "Add to",
  "taskSearch.addAndEdit": "Add & Edit",
  "taskSearch.addAndRun": "Add & Run",
  "taskSearch.source.taskPool": "Task Pool",
  "taskSearch.source.microTasks": "Micro Tasks",
  "taskSearch.source.scheduled": "Scheduled",
  "taskSearch.adding": "Adding...",

  // ── AlarmQueuePanel ──────────────────────────────────────────
  "aqPanel.title": "Alarm Queue",
  "aqPanel.noEntries": "No alarm queue entries yet.",
  "aqPanel.updateBtn": "Update Alarm Queue",
  "aqPanel.clearBtn": "Clear Queue",

  // ── Language toggle (shows the OTHER language label) ──────────
  "lang.toggle": "中文",
} as const;
