const obsidian = require("obsidian");

const VIEW_TYPE = "task-aggregator-view";

const MONTHS = {
    jan: "01", january: "01",
    feb: "02", february: "02",
    mar: "03", march: "03",
    apr: "04", april: "04",
    may: "05",
    jun: "06", june: "06",
    jul: "07", july: "07",
    aug: "08", august: "08",
    sep: "09", september: "09",
    oct: "10", october: "10",
    nov: "11", november: "11",
    dec: "12", december: "12",
};

function normalize(y, m, d) {
    return `${y}-${m.padStart(2, "0")}-${d.padStart(2, "0")}`;
}

class TaskAggregatorView extends obsidian.ItemView {
    constructor(leaf, app) {
        super(leaf);
        this.app = app;
    }

    getViewType() {
        return VIEW_TYPE;
    }

    getDisplayText() {
        return "Task Aggregator";
    }

    async onOpen() {
        await this.render();
    }

    async render() {
        const container = this.contentEl;
        container.empty();

        // Header
        const header = container.createEl("div");
        header.style.display = "flex";
        header.style.justifyContent = "space-between";
        header.style.alignItems = "center";
        header.style.marginBottom = "10px";

        header.createEl("h2", { text: "Tasks" });

        const btn = header.createEl("button", { text: "Refresh" });
        btn.onclick = async () => {
            btn.setText("...");
            await this.render();
        };

        const tasks = await this.getAllTasks();

        if (tasks.length === 0) {
            container.createEl("p", { text: "No tasks found" });
            return;
        }

        const grouped = this.groupByDate(tasks);

        const sortedDates = Object.keys(grouped).sort((a, b) => {
            if (a === "No Date") return 1;
            if (b === "No Date") return -1;
            return new Date(a) - new Date(b);
        });

        for (const date of sortedDates) {
            const section = container.createEl("div");
            section.style.marginBottom = "16px";

            const title = section.createEl("h3", { text: date });
            title.style.borderBottom =
                "1px solid var(--background-modifier-border)";
            title.style.paddingBottom = "4px";

            for (const task of grouped[date]) {
                const item = section.createEl("div");

                item.style.padding = "6px 8px";
                item.style.marginTop = "4px";
                item.style.borderRadius = "6px";
                item.style.background = "var(--background-secondary)";

                item.setText(task.text + "  —  " + task.file);
            }
        }
    }

    async getAllTasks() {
        const files = this.app.vault.getMarkdownFiles();
        const tasks = [];

        for (const file of files) {
            const content = await this.app.vault.read(file);
            const lines = content.split("\n");

            for (const line of lines) {
                if (/^\s*[-*] \[ \]/.test(line)) {
                    const text = line.replace(/^\s*[-*] \[ \] /, "").trim();
                    const date = this.extractDate(text);

                    tasks.push({
                        text,
                        file: file.basename,
                        date,
                    });
                }
            }
        }

        return tasks;
    }

    extractDate(text) {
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
            /\b(jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|jun(?:e)?|jul(?:y)?|aug(?:ust)?|sep(?:tember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)\s+(\d{1,2}),?\s+(\d{4})\b/i,
        );
        if (match) {
            const m = MONTHS[match[1].toLowerCase()];
            const d = match[2].padStart(2, "0");
            return normalize(match[3], m, d);
        }

        // DD Month YYYY  (e.g. 29 March 2026  or  29 Mar 2026)
        match = text.match(
            /\b(\d{1,2})\s+(jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|jun(?:e)?|jul(?:y)?|aug(?:ust)?|sep(?:tember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)\s+(\d{4})\b/i,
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
        // Heuristic: if first > 12 → DD/MM or DD-MM; if second > 12 → MM/DD or MM-DD
        match = text.match(/\b(\d{2})[\/-](\d{2})[\/-](\d{4})\b/);
        if (match) {
            const first = parseInt(match[1], 10);
            const second = parseInt(match[2], 10);
            const year = match[3];
            if (first > 12) return normalize(year, match[2], match[1]); // DD/MM/YYYY
            if (second > 12) return normalize(year, match[1], match[2]); // MM/DD/YYYY
            // Both ≤ 12 — default to MM/DD/YYYY
            return normalize(year, match[1], match[2]);
        }

        return "No Date";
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
}

module.exports = class TaskAggregatorPlugin extends obsidian.Plugin {
    async onload() {
        this.registerView(
            VIEW_TYPE,
            (leaf) => new TaskAggregatorView(leaf, this.app),
        );

        this.addRibbonIcon("checkmark", "Open Task Aggregator", () => {
            this.activateView();
        });
    }

    async activateView() {
        let leaf = this.app.workspace.getLeavesOfType(VIEW_TYPE)[0];

        if (!leaf) {
            leaf = this.app.workspace.getRightLeaf(false);
            await leaf.setViewState({
                type: VIEW_TYPE,
                active: true,
            });
        }

        this.app.workspace.revealLeaf(leaf);
    }
};
