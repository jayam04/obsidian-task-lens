const obsidian = require("obsidian");

const VIEW_TYPE = "task-lens-view";

// ── Date Parsing ─────────────────────────────────────────────────────────────

const MONTHS = {
    jan: "01",
    january: "01",
    feb: "02",
    february: "02",
    mar: "03",
    march: "03",
    apr: "04",
    april: "04",
    may: "05",
    jun: "06",
    june: "06",
    jul: "07",
    july: "07",
    aug: "08",
    august: "08",
    sep: "09",
    september: "09",
    oct: "10",
    october: "10",
    nov: "11",
    november: "11",
    dec: "12",
    december: "12",
};

const MONTH_PATTERN =
    "jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|jun(?:e)?|jul(?:y)?|aug(?:ust)?|sep(?:tember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?";

function normalize(y, m, d) {
    return `${y}-${m.padStart(2, "0")}-${d.padStart(2, "0")}`;
}

function extractDate(text, options = {}) {
    const monthFirst = options.monthFirst !== false;

    // 📅 YYYY-MM-DD (Obsidian Tasks plugin format)
    let match = text.match(/📅\s*(\d{4}-\d{2}-\d{2})/);
    if (match) return match[1];

    // Natural language: today, tomorrow, yesterday
    const nl = text.match(/\b(today|tomorrow|yesterday)\b/i);
    if (nl) {
        const now = new Date();
        const word = nl[1].toLowerCase();
        if (word === "tomorrow") now.setDate(now.getDate() + 1);
        else if (word === "yesterday") now.setDate(now.getDate() - 1);
        const y = now.getFullYear();
        const m = String(now.getMonth() + 1).padStart(2, "0");
        const d = String(now.getDate()).padStart(2, "0");
        return `${y}-${m}-${d}`;
    }

    // YYYY-MM-DD
    match = text.match(/\b(\d{4})-(\d{2})-(\d{2})\b/);
    if (match) return normalize(match[1], match[2], match[3]);

    // YYYY/MM/DD
    match = text.match(/\b(\d{4})\/(\d{2})\/(\d{2})\b/);
    if (match) return normalize(match[1], match[2], match[3]);

    // Month DD, YYYY  (e.g. March 29, 2026  or  Mar 29 2026)
    match = text.match(
        new RegExp(`\\b(${MONTH_PATTERN})\\s+(\\d{1,2}),?\\s+(\\d{4})\\b`, "i"),
    );
    if (match) {
        const m = MONTHS[match[1].toLowerCase()];
        const d = match[2].padStart(2, "0");
        return normalize(match[3], m, d);
    }

    // DD Month YYYY  (e.g. 29 March 2026  or  29 Mar 2026)
    match = text.match(
        new RegExp(`\\b(\\d{1,2})\\s+(${MONTH_PATTERN})\\s+(\\d{4})\\b`, "i"),
    );
    if (match) {
        const d = match[1].padStart(2, "0");
        const m = MONTHS[match[2].toLowerCase()];
        return normalize(match[3], m, d);
    }

    // DD.MM.YYYY
    match = text.match(/\b(\d{2})\.(\d{2})\.(\d{4})\b/);
    if (match) return normalize(match[3], match[2], match[1]);

    // Ambiguous numeric: XX/YY/YYYY or XX-YY-YYYY
    // If first > 12 → always DD/MM; if second > 12 → always MM/DD
    // When both ≤ 12, use the monthFirst preference
    match = text.match(/\b(\d{2})[\/-](\d{2})[\/-](\d{4})\b/);
    if (match) {
        const first = parseInt(match[1], 10);
        const second = parseInt(match[2], 10);
        const year = match[3];
        if (first > 12) return normalize(year, match[2], match[1]);
        if (second > 12) return normalize(year, match[1], match[2]);
        if (monthFirst) return normalize(year, match[1], match[2]);
        return normalize(year, match[2], match[1]);
    }

    return "No Date";
}

// ── Urgency Icons ────────────────────────────────────────────────────────────

function getUrgencyIcon(dateStr) {
    if (!dateStr || dateStr === "No Date") return "⚪";

    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const due = new Date(dateStr + "T00:00:00");
    const diffDays = Math.floor((due - today) / 86400000);

    if (diffDays < 0) return "🔴"; // overdue
    if (diffDays === 0) return "🟡"; // due today
    if (diffDays <= 7) return "🟢"; // due within 7 days
    return "⚪"; // due later
}

function getUrgencyColor(dateStr) {
    if (!dateStr || dateStr === "No Date") return null;

    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const due = new Date(dateStr + "T00:00:00");
    const diffDays = Math.floor((due - today) / 86400000);

    if (diffDays < 0) return "var(--text-error)"; // red — overdue
    if (diffDays === 0) return "var(--text-warning)"; // yellow — today
    if (diffDays <= 7) return "var(--color-green)"; // green — soon
    return null; // no color — later
}

// ── Time Tracking ────────────────────────────────────────────────────────────

const TIME_LOGS_MARKER = "— time-logs:";

function parseTimeSessions(text) {
    const sessions = [];
    let runningIdx = -1;

    const markerIdx = text.indexOf(TIME_LOGS_MARKER);
    if (markerIdx === -1) return { sessions, isRunning: false, runningIdx };

    const logPart = text.slice(markerIdx + TIME_LOGS_MARKER.length);
    const re = /▶️\s*(\d{4}-\d{2}-\d{2}\s+\d{1,2}:\d{2})(?:\s*⏹️\s*(\d{4}-\d{2}-\d{2}\s+\d{1,2}:\d{2}))?/g;
    let match;
    while ((match = re.exec(logPart)) !== null) {
        sessions.push({ startStr: match[1], endStr: match[2] || null });
    }

    if (sessions.length > 0 && sessions[sessions.length - 1].endStr === null) {
        runningIdx = sessions.length - 1;
    }

    return { sessions, isRunning: runningIdx >= 0, runningIdx };
}

function parseDateTimeToMs(dtStr) {
    const parts = dtStr.match(/^(\d{4})-(\d{2})-(\d{2})\s+(\d{1,2}):(\d{2})$/);
    if (!parts) return NaN;
    return new Date(
        +parts[1],
        +parts[2] - 1,
        +parts[3],
        +parts[4],
        +parts[5],
    ).getTime();
}

function computeDurationMs(startStr, endStr) {
    return parseDateTimeToMs(endStr) - parseDateTimeToMs(startStr);
}

function formatDuration(ms) {
    if (!ms || ms < 0) ms = 0;
    const totalSec = Math.floor(ms / 1000);
    const h = Math.floor(totalSec / 3600);
    const m = Math.floor((totalSec % 3600) / 60);
    const s = totalSec % 60;
    const parts = [];
    if (h > 0) parts.push(h + "h");
    if (m > 0) parts.push(m + "m");
    if (s > 0 || parts.length === 0) parts.push(s + "s");
    return parts.join(" ");
}

const MONTH_ABBREVS = [
    "Jan", "Feb", "Mar", "Apr", "May", "Jun",
    "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
];

function formatTimeDisplay(dtStr) {
    const dateMatch = dtStr.match(/^(\d{4})-(\d{2})-(\d{2})\s+(\d{1,2}):(\d{2})$/);
    if (!dateMatch) return dtStr;

    const now = new Date();
    const y = +dateMatch[1];
    const mo = +dateMatch[2];
    const d = +dateMatch[3];
    const hh = dateMatch[4];
    const mm = dateMatch[5];

    if (
        y === now.getFullYear() &&
        mo === now.getMonth() + 1 &&
        d === now.getDate()
    ) {
        return `${hh}:${mm}`;
    }
    return `${MONTH_ABBREVS[mo - 1]} ${d}, ${hh}:${mm}`;
}

function formatNow() {
    const now = new Date();
    const y = now.getFullYear();
    const mo = String(now.getMonth() + 1).padStart(2, "0");
    const d = String(now.getDate()).padStart(2, "0");
    const hh = String(now.getHours()).padStart(2, "0");
    const mm = String(now.getMinutes()).padStart(2, "0");
    return `${y}-${mo}-${d} ${hh}:${mm}`;
}

function stripTimeLogs(text) {
    const idx = text.indexOf(TIME_LOGS_MARKER);
    if (idx === -1) return text;
    return text.slice(0, idx).trim();
}

// ── Settings ─────────────────────────────────────────────────────────────────

const DEFAULT_SETTINGS = {
    dateFormat: "month-first", // "month-first" | "day-first"
    fileScope: "all-files", // "all-files" | "current-file"
    hideObsidianTaskDates: false, // Strip 📅 YYYY-MM-DD from rendered task text
    hideOtherDates: false, // Hide the due-date date if text has multiple dates
    urgencyDisplay: "icons", // "icons" | "dots"
    autoRefresh: false, // Auto-re-render on file changes
};

class TaskAggregatorSettingTab extends obsidian.PluginSettingTab {
    constructor(app, plugin) {
        super(app, plugin);
        this.plugin = plugin;
    }

    display() {
        const { containerEl } = this;
        containerEl.empty();

        containerEl.createEl("h2", { text: "Task Lens Settings" });

        new obsidian.Setting(containerEl)
            .setName("Ambiguous date format")
            .setDesc(
                "How to interpret dates like 01/02/2026 where both parts are ≤ 12.",
            )
            .addDropdown((dropdown) =>
                dropdown
                    .addOption("month-first", "Month first (MM/DD)")
                    .addOption("day-first", "Day first (DD/MM)")
                    .setValue(this.plugin.settings.dateFormat)
                    .onChange(async (value) => {
                        this.plugin.settings.dateFormat = value;
                        await this.plugin.saveData(this.plugin.settings);
                    }),
            );

        new obsidian.Setting(containerEl)
            .setName("Task source")
            .setDesc(
                "Show tasks from all files or only the currently open file.",
            )
            .addDropdown((dropdown) =>
                dropdown
                    .addOption("all-files", "All files")
                    .addOption("current-file", "Current file only")
                    .setValue(this.plugin.settings.fileScope)
                    .onChange(async (value) => {
                        this.plugin.settings.fileScope = value;
                        await this.plugin.saveData(this.plugin.settings);
                    }),
            );

        new obsidian.Setting(containerEl)
            .setName("Hide Obsidian Tasks scheduled date")
            .setDesc(
                'Strip 📅 YYYY-MM-DD from task text in the list.',
            )
            .addToggle((toggle) =>
                toggle
                    .setValue(this.plugin.settings.hideObsidianTaskDates)
                    .onChange(async (value) => {
                        this.plugin.settings.hideObsidianTaskDates = value;
                        await this.plugin.saveData(this.plugin.settings);
                    }),
            );

        new obsidian.Setting(containerEl)
            .setName("Hide due date from text")
            .setDesc(
                "If a task has multiple dates, hide the one used for due-date grouping.",
            )
            .addToggle((toggle) =>
                toggle
                    .setValue(this.plugin.settings.hideOtherDates)
                    .onChange(async (value) => {
                        this.plugin.settings.hideOtherDates = value;
                        await this.plugin.saveData(this.plugin.settings);
                    }),
            );

        new obsidian.Setting(containerEl)
            .setName("Urgency display")
            .setDesc(
                "Show colored emoji icons, or use bullet dots with colored task text.",
            )
            .addDropdown((dropdown) =>
                dropdown
                    .addOption("icons", "Icons (🔴🟡🟢)")
                    .addOption("dots", "Dots with colored text (•)")
                    .setValue(this.plugin.settings.urgencyDisplay)
                    .onChange(async (value) => {
                        this.plugin.settings.urgencyDisplay = value;
                        await this.plugin.saveData(this.plugin.settings);
                    }),
            );

        new obsidian.Setting(containerEl)
            .setName("Auto-refresh")
            .setDesc(
                "Automatically re-render the task list when files change.",
            )
            .addToggle((toggle) =>
                toggle
                    .setValue(this.plugin.settings.autoRefresh)
                    .onChange(async (value) => {
                        this.plugin.settings.autoRefresh = value;
                        await this.plugin.saveData(this.plugin.settings);
                    }),
            );
    }
}

// ── View ─────────────────────────────────────────────────────────────────────

class TaskAggregatorView extends obsidian.ItemView {
    constructor(leaf, app) {
        super(leaf);
        this.app = app;
    }

    getViewType() {
        return VIEW_TYPE;
    }

    getDisplayText() {
        return "Task Lens";
    }

    async onOpen() {
        await this.render();

        const debouncedRender = obsidian.debounce(
            () => {
                if (this.getSettings().autoRefresh) this.render();
            },
            500,
            true,
        );

        // Watch file modifications and deletions
        this.registerEvent(
            this.app.vault.on("modify", debouncedRender),
        );
        this.registerEvent(
            this.app.vault.on("delete", debouncedRender),
        );

        // Watch active file changes (for current-file scope)
        this.registerEvent(
            this.app.workspace.on("file-open", debouncedRender),
        );

        // Watch file creation — register after layout ready to avoid startup flood
        this.app.workspace.onLayoutReady(() => {
            this.registerEvent(
                this.app.vault.on("create", debouncedRender),
            );
        });
    }

    async onClose() {
        this.stopTimerInterval();
    }

    getSettings() {
        const plugin = this.app.plugins.getPlugin("task-lens");
        return plugin?.settings ?? DEFAULT_SETTINGS;
    }

    getMonthFirst() {
        return this.getSettings().dateFormat === "month-first";
    }

    getFileScope() {
        return this.getSettings().fileScope ?? "all-files";
    }

    async toggleFileScope() {
        const plugin = this.app.plugins.getPlugin("task-lens");
        if (!plugin) return;
        const current = plugin.settings.fileScope ?? "all-files";
        plugin.settings.fileScope =
            current === "all-files" ? "current-file" : "all-files";
        await plugin.saveData(plugin.settings);
        await this.render();
    }

    countDates(text) {
        let count = 0;
        if (/📅\s*\d{4}-\d{2}-\d{2}/.test(text)) count++;
        if (/\b(today|tomorrow|yesterday)\b/i.test(text)) count++;
        if (/\b\d{4}-\d{2}-\d{2}\b/.test(text)) count++;
        if (/\b\d{4}\/\d{2}\/\d{2}\b/.test(text)) count++;
        if (
            new RegExp(
                `\\b(${MONTH_PATTERN})\\s+\\d{1,2},?\\s+\\d{4}\\b`,
                "i",
            ).test(text)
        )
            count++;
        if (
            new RegExp(
                `\\b\\d{1,2}\\s+(${MONTH_PATTERN})\\s+\\d{4}\\b`,
                "i",
            ).test(text)
        )
            count++;
        if (/\b\d{2}\.\d{2}\.\d{4}\b/.test(text)) count++;
        if (/\b\d{2}[\/-]\d{2}[\/-]\d{4}\b/.test(text)) count++;
        return count;
    }

    displayText(text, dueDate) {
        const settings = this.getSettings();
        let result = stripTimeLogs(text);

        // Strip Obsidian Tasks scheduled dates (📅 YYYY-MM-DD)
        if (settings.hideObsidianTaskDates) {
            result = result.replace(/📅\s*\d{4}-\d{2}-\d{2}\s*/g, "").trim();
        }

        // Hide the due date if the text has multiple dates
        if (settings.hideOtherDates && dueDate && dueDate !== "No Date") {
            const dateCount = this.countDates(result);
            if (dateCount >= 2) {
                const monthFirst = this.getMonthFirst();

                // Find and remove the specific due-date match (same priority as extractDate)
                const patterns = [
                    /\b(\d{4})-(\d{2})-(\d{2})\b/,
                    /\b(\d{4})\/(\d{2})\/(\d{2})\b/,
                    new RegExp(
                        `\\b(${MONTH_PATTERN})\\s+(\\d{1,2}),?\\s+(\\d{4})\\b`,
                        "i",
                    ),
                    new RegExp(
                        `\\b(\\d{1,2})\\s+(${MONTH_PATTERN})\\s+(\\d{4})\\b`,
                        "i",
                    ),
                    /\b(\d{2})\.(\d{2})\.(\d{4})\b/,
                    /\b(\d{2})[\/-](\d{2})[\/-](\d{4})\b/,
                    /\b(today|tomorrow|yesterday)\b/i,
                ];

                for (const pattern of patterns) {
                    const m = result.match(pattern);
                    if (!m) continue;

                    let normalized;
                    if (pattern === patterns[0]) {
                        normalized = normalize(m[1], m[2], m[3]);
                    } else if (pattern === patterns[1]) {
                        normalized = normalize(m[1], m[2], m[3]);
                    } else if (pattern === patterns[2]) {
                        normalized = normalize(
                            m[3],
                            MONTHS[m[1].toLowerCase()],
                            m[2].padStart(2, "0"),
                        );
                    } else if (pattern === patterns[3]) {
                        normalized = normalize(
                            m[3],
                            MONTHS[m[2].toLowerCase()],
                            m[1].padStart(2, "0"),
                        );
                    } else if (pattern === patterns[4]) {
                        normalized = normalize(m[3], m[2], m[1]);
                    } else if (pattern === patterns[5]) {
                        const first = parseInt(m[1], 10);
                        const second = parseInt(m[2], 10);
                        if (first > 12)
                            normalized = normalize(m[3], m[2], m[1]);
                        else if (second > 12)
                            normalized = normalize(m[3], m[1], m[2]);
                        else if (monthFirst)
                            normalized = normalize(m[3], m[1], m[2]);
                        else normalized = normalize(m[3], m[2], m[1]);
                    } else if (pattern === patterns[6]) {
                        const now = new Date();
                        const word = m[1].toLowerCase();
                        if (word === "tomorrow")
                            now.setDate(now.getDate() + 1);
                        else if (word === "yesterday")
                            now.setDate(now.getDate() - 1);
                        const y = now.getFullYear();
                        const mo = String(now.getMonth() + 1).padStart(2, "0");
                        const d = String(now.getDate()).padStart(2, "0");
                        normalized = `${y}-${mo}-${d}`;
                    }

                    if (normalized === dueDate) {
                        result =
                            result.slice(0, m.index) +
                            result.slice(m.index + m[0].length);
                        result = result.replace(/\s{2,}/g, " ").trim();
                        break;
                    }
                }
            }
        }

        return result;
    }

    async render() {
        const container = this.contentEl;
        const scrollTop = container.scrollTop;

        const fileScope = this.getFileScope();
        const showFilename = fileScope === "all-files";

        // Build header on a detached element (not yet in DOM)
        const header = createEl("div");
        header.style.display = "flex";
        header.style.justifyContent = "space-between";
        header.style.alignItems = "center";
        header.style.marginBottom = "10px";

        const titleEl = header.createEl("h2");
        titleEl.style.display = "flex";
        titleEl.style.alignItems = "center";
        titleEl.style.gap = "6px";
        obsidian.setIcon(titleEl.createEl("span"), "search");
        titleEl.createSpan({ text: "Task Lens" });

        const controls = header.createEl("div");
        controls.style.display = "flex";
        controls.style.gap = "6px";

        // File scope toggle button
        const scopeBtn = controls.createEl("button", {
            text: fileScope === "all-files" ? "All files" : "Current file",
        });
        scopeBtn.title =
            fileScope === "all-files"
                ? "Showing all files — click to switch to current file"
                : "Showing current file — click to switch to all files";
        scopeBtn.onclick = async () => {
            scopeBtn.setText("...");
            await this.toggleFileScope();
        };

        // Refresh button
        const btn = controls.createEl("button", { text: "Refresh" });
        btn.onclick = async () => {
            btn.setText("...");
            await this.render();
        };

        // Settings button
        const settingsBtn = controls.createEl("button");
        settingsBtn.title = "Open settings";
        settingsBtn.style.background = "none";
        settingsBtn.style.border = "none";
        settingsBtn.style.cursor = "pointer";
        settingsBtn.style.padding = "4px";
        settingsBtn.style.display = "flex";
        settingsBtn.style.alignItems = "center";
        obsidian.setIcon(settingsBtn, "settings");
        settingsBtn.onclick = () => {
            this.app.setting.open();
            this.app.setting.openTabById("task-lens");
        };

        const tasks = await this.getAllTasks();

        if (tasks.length === 0) {
            // Build all content before touching live DOM
            const emptyEl = createEl("p", { text: "No tasks found" });
            container.empty();
            container.appendChild(header);
            container.appendChild(emptyEl);
            return;
        }

        const grouped = this.groupByDate(tasks);

        const sortedDates = Object.keys(grouped).sort((a, b) => {
            if (a === "No Date") return 1;
            if (b === "No Date") return -1;
            return new Date(a) - new Date(b);
        });

        // Build all sections on detached elements
        const sections = [];
        for (const date of sortedDates) {
            const section = createEl("div");
            section.style.marginBottom = "16px";

            const title = section.createEl("h3", { text: date });
            title.style.borderBottom =
                "1px solid var(--background-modifier-border)";
            title.style.paddingBottom = "4px";

            for (const task of grouped[date]) {
                const item = section.createEl("div");
                item.classList.add("ta-task");
                item.style.marginTop = "4px";
                item.style.display = "flex";
                item.style.flexDirection = "column";
                item.style.gap = "2px";
                item.style.cursor = "pointer";
                item.onclick = async () => {
                    const leaf = this.app.workspace.getLeaf();
                    await leaf.openFile(task.file, { eState: { line: task.line } });
                };

                const parsed = parseTimeSessions(task.text);

                // Urgency indicator
                const displayMode = this.getSettings().urgencyDisplay ?? "icons";

                // Row 2: icon + task text in 2 columns
                const mainLine = item.createEl("div");
                mainLine.style.display = "flex";
                mainLine.style.alignItems = "flex-start";
                mainLine.style.gap = "6px";

                const iconEl = mainLine.createEl("span");
                iconEl.style.flexShrink = "0";
                iconEl.style.lineHeight = "1.4";

                const textWrap = mainLine.createEl("span");
                textWrap.style.flex = "1";
                textWrap.classList.add("ta-task-text-wrap");

                if (displayMode === "dots") {
                    iconEl.setText("•");
                    const color = getUrgencyColor(task.date);
                    if (color) textWrap.style.color = color;
                } else {
                    iconEl.setText(getUrgencyIcon(task.date));
                }

                // Render task text as Markdown
                const displayText = this.displayText(task.text, task.date);
                await obsidian.MarkdownRenderer.renderMarkdown(
                    displayText,
                    textWrap,
                    task.file,
                    this,
                );

                // Add buttons to mainLine
                const btnContainer = mainLine.createEl("div");
                btnContainer.style.display = "flex";
                btnContainer.style.gap = "4px";
                btnContainer.style.alignItems = "center";
                btnContainer.style.marginLeft = "auto";

                // Start / Stop button
                if (parsed.isRunning) {
                    const stopBtn = btnContainer.createEl("button");
                    stopBtn.classList.add("ta-time-btn", "ta-time-stop-btn");
                    stopBtn.setText("⏹");
                    stopBtn.title = "Stop tracking";
                    stopBtn.onclick = async (e) => {
                        e.stopPropagation();
                        await this.stopTracking(task);
                    };
                    item.classList.add("ta-task-running");
                } else {
                    const startBtn = btnContainer.createEl("button");
                    startBtn.classList.add("ta-time-btn", "ta-time-start-btn");
                    startBtn.setText("▶ Start");
                    startBtn.title = "Start tracking";
                    startBtn.onclick = async (e) => {
                        e.stopPropagation();
                        await this.startTracking(task);
                    };
                }

                // Finish button
                if (parsed.sessions.length > 0) {
                    const finishBtn = btnContainer.createEl("button");
                    finishBtn.classList.add("ta-time-btn");
                    finishBtn.setText("Finish");
                    finishBtn.title = "Finish tracking and summarize logs";
                    finishBtn.onclick = async (e) => {
                        e.stopPropagation();
                        await this.finishTracking(task);
                    };
                }

                // Row 1: parent chain (shown above if present)
                if (task.parentChain && task.parentChain.length > 0) {
                    const chainLine = item.createEl("div");
                    chainLine.style.fontSize = "12px";
                    chainLine.style.opacity = "0.6";
                    chainLine.style.paddingLeft = "24px";
                    chainLine.style.fontStyle = "italic";
                    chainLine.setText(task.parentChain.join(" > "));
                    item.insertBefore(chainLine, mainLine);
                }

                // Row 3: filename suffix (only in all-files mode)
                if (showFilename) {
                    const meta = item.createEl("div");
                    meta.style.fontSize = "11px";
                    meta.style.opacity = "0.5";
                    meta.style.paddingLeft = "24px";
                    meta.setText(task.file.basename);
                }

                // Row 4: time tracking
                this.renderTimeRow(item, task, parsed);
            }
            sections.push(section);
        }

        // Swap in new DOM atomically — old content stays visible until now
        container.empty();
        container.appendChild(header);
        for (const section of sections) {
            container.appendChild(section);
        }

        // Restore scroll position after DOM swap
        requestAnimationFrame(() => {
            container.scrollTop = scrollTop;
        });
    }

    async getAllTasks() {
        const monthFirst = this.getMonthFirst();
        const fileScope = this.getFileScope();

        let files;
        if (fileScope === "current-file") {
            const activeFile = this.app.workspace.getActiveFile();
            if (!activeFile || activeFile.extension !== "md") return [];
            files = [activeFile];
        } else {
            files = this.app.vault.getMarkdownFiles();
        }

        const tasks = [];

        for (const file of files) {
            const content = await this.app.vault.read(file);
            const lines = content.split("\n");

            // parentStack: { indentLevel: "list item text" }
            // Tracks both tasks and regular list items for parent chain
            const parentStack = {};

            for (let i = 0; i < lines.length; i++) {
                const line = lines[i];
                const listMatch = line.match(/^(\s*)[-*] (.*)/);
                if (!listMatch) continue;

                const indent = listMatch[1].length;
                const isTask = /^\s*[-*] \[ \]/.test(line);

                // Build parent chain from stack (all ancestors below indent)
                const parentChain = [];
                for (let lvl = indent - 1; lvl >= 0; lvl--) {
                    if (parentStack[lvl] !== undefined) {
                        parentChain.unshift(parentStack[lvl]);
                    }
                }

                let stackText;
                if (isTask) {
                    const text = line.replace(/^\s*[-*] \[ \] /, "").trim();
                    const cleanText = stripTimeLogs(text);
                    const date = extractDate(cleanText, { monthFirst });
                    stackText = text;

                    tasks.push({
                        text,
                        file,
                        line: i,
                        date,
                        parentChain,
                    });
                } else {
                    // Regular list item — use text after "- " or "* "
                    stackText = listMatch[2].trim();
                }

                // Update stack and clear children below this level
                parentStack[indent] = stackText;
                for (const key of Object.keys(parentStack)) {
                    if (parseInt(key, 10) > indent) {
                        delete parentStack[key];
                    }
                }
            }
        }

        return tasks;
    }

    groupByDate(tasks) {
        const grouped = {};

        for (const task of tasks) {
            const key = task.date || "No Date";

            if (!grouped[key]) grouped[key] = [];
            grouped[key].push(task);
        }

        return grouped;
    }

    // ── Time Tracking ─────────────────────────────────────────────────────

    async startTracking(task) {
        // Auto-stop any currently running task
        const allTasks = await this.getAllTasks();
        for (const t of allTasks) {
            const parsed = parseTimeSessions(t.text);
            if (parsed.isRunning) {
                // If the running task IS this task, just stop — don't start a new session
                if (
                    t.file.path === task.file.path &&
                    t.line === task.line
                ) {
                    await this.stopTracking(t);
                    return;
                }
                // Different task running — stop it, then start this one
                await this.stopTracking(t);
                break;
            }
        }

        const ts = formatNow();
        await this.app.vault.process(task.file, (content) => {
            const lines = content.split("\n");
            const hasMarker = lines[task.line].indexOf(TIME_LOGS_MARKER) !== -1;
            if (hasMarker) {
                lines[task.line] = lines[task.line] + " ▶️ " + ts;
            } else {
                lines[task.line] =
                    lines[task.line] + " " + TIME_LOGS_MARKER + " ▶️ " + ts;
            }
            return lines.join("\n");
        });
    }

    async stopTracking(task) {
        const ts = formatNow();
        await this.app.vault.process(task.file, (content) => {
            const lines = content.split("\n");
            lines[task.line] = lines[task.line] + " ⏹️ " + ts;
            return lines.join("\n");
        });
    }

    async finishTracking(task) {
        const parsed = parseTimeSessions(task.text);
        if (!parsed || parsed.sessions.length === 0) return;

        let totalMs = 0;
        let firstStartStr = null;
        for (let i = 0; i < parsed.sessions.length; i++) {
            const s = parsed.sessions[i];
            if (!firstStartStr) firstStartStr = s.startStr;
            let endStr = s.endStr;
            if (!endStr && i === parsed.runningIdx) {
                endStr = formatNow();
            }
            totalMs += computeDurationMs(s.startStr, endStr);
        }

        const totalSec = Math.floor(totalMs / 1000);
        const h = Math.floor(totalSec / 3600);
        const m = Math.max(1, Math.round((totalSec % 3600) / 60));

        const hStr = h === 1 ? "hour" : "hours";
        const mStr = m === 1 ? "minute" : "minutes";

        let timeStr = "";
        if (h > 0) {
            timeStr = `${h} ${hStr} and ${m} ${mStr}.`;
        } else {
            timeStr = `${m} ${mStr}.`;
        }

        const dateMatch = firstStartStr.match(/^(\d{4})-(\d{2})-(\d{2})\s+(\d{1,2}):(\d{2})$/);
        let dateStr = "";
        if (dateMatch) {
            const y = dateMatch[1];
            const mo = +dateMatch[2];
            const d = +dateMatch[3];
            dateStr = `${MONTH_ABBREVS[mo - 1]} ${d}, ${y}`;
        }

        const replaceStr = `— on ${dateStr} took ${timeStr}`;

        await this.app.vault.process(task.file, (content) => {
            const lines = content.split("\n");
            let line = lines[task.line];
            const markerIdx = line.indexOf(TIME_LOGS_MARKER);
            if (markerIdx !== -1) {
                line = line.slice(0, markerIdx).trimEnd() + " " + replaceStr;
            }
            lines[task.line] = line;
            return lines.join("\n");
        });
    }

    renderTimeRow(item, task, parsed) {
        if (!parsed) parsed = parseTimeSessions(task.text);
        if (parsed.sessions.length === 0) return;

        const row = item.createEl("div");
        row.classList.add("ta-time-row");

        let totalMs = 0;
        let elapsedEl = null;

        for (let i = 0; i < parsed.sessions.length; i++) {
            const s = parsed.sessions[i];
            const isRunning = i === parsed.runningIdx;

            const pair = row.createEl("span");
            pair.classList.add("ta-time-pair");

            pair.setText("▶" + formatTimeDisplay(s.startStr));

            if (s.endStr) {
                pair.setText(
                    pair.textContent + " ⏹" + formatTimeDisplay(s.endStr),
                );
                totalMs += computeDurationMs(s.startStr, s.endStr);
            } else {
                // Currently running — show elapsed
                const elapsed = Date.now() - parseDateTimeToMs(s.startStr);
                totalMs += elapsed;
                elapsedEl = pair.createEl("span");
                elapsedEl.classList.add("ta-time-elapsed");
                elapsedEl.dataset.startStr = s.startStr;
                elapsedEl.setText(" ⏱ " + formatDuration(elapsed));
            }

            // Add spacing between pairs
            if (i < parsed.sessions.length - 1) {
                row.createSpan({ text: "  " });
            }
        }

        // Total
        const totalSpan = row.createEl("span");
        totalSpan.classList.add("ta-time-total");
        totalSpan.setText(" Total: " + formatDuration(totalMs));
        if (parsed.isRunning) {
            totalSpan.dataset.type = "running-total";
            totalSpan.dataset.baseMs = String(totalMs);
        }

        // Start live timer interval if running
        if (parsed.isRunning) {
            this.startTimerInterval();
        }
    }

    startTimerInterval() {
        if (this._timerInterval) return;
        this._timerInterval = setInterval(() => {
            const elapsedEls = this.contentEl.querySelectorAll(
                ".ta-time-elapsed",
            );
            elapsedEls.forEach((el) => {
                const startStr = el.dataset.startStr;
                if (!startStr) return;
                const elapsed = Date.now() - parseDateTimeToMs(startStr);
                el.setText(" ⏱ " + formatDuration(elapsed));
            });
            const totalEls = this.contentEl.querySelectorAll(
                '[data-type="running-total"]',
            );
            totalEls.forEach((el) => {
                const baseMs = parseInt(el.dataset.baseMs || "0", 10);
                el.setText(" Total: " + formatDuration(baseMs + 1000));
                el.dataset.baseMs = String(baseMs + 1000);
            });
        }, 1000);
    }

    stopTimerInterval() {
        if (this._timerInterval) {
            clearInterval(this._timerInterval);
            this._timerInterval = null;
        }
    }
}

// ── Plugin ───────────────────────────────────────────────────────────────────

module.exports = class TaskAggregatorPlugin extends obsidian.Plugin {
    async onload() {
        this.settings = Object.assign(
            {},
            DEFAULT_SETTINGS,
            await this.loadData(),
        );

        this.addSettingTab(new TaskAggregatorSettingTab(this.app, this));

        this.registerView(
            VIEW_TYPE,
            (leaf) => new TaskAggregatorView(leaf, this.app),
        );

        this.addRibbonIcon("checkmark", "Toggle Task Lens", () => {
            this.activateView();
        });
    }

    async activateView() {
        const { workspace } = this.app;
        const leaves = workspace.getLeavesOfType(VIEW_TYPE);

        if (leaves.length > 0) {
            const leaf = leaves[0];
            if (leaf.view?.containerEl?.isShown()) {
                leaf.detach();
                return;
            }
            workspace.revealLeaf(leaf);
            return;
        }

        const leaf = workspace.getRightLeaf(false);
        if (!leaf) return;
        await leaf.setViewState({
            type: VIEW_TYPE,
            active: true,
        });
        workspace.revealLeaf(leaf);
    }
};
