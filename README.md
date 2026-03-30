# 🔍 Task Lens for Obsidian

> 📋 A plugin that scans your vault for unchecked tasks, groups them by due date, and lets you jump straight to any task with a single click.

![Version](https://img.shields.io/badge/version-1.0.0-blue?style=flat-square)
![Obsidian](https://img.shields.io/badge/obsidian--min-1.5.0-purple?style=flat-square&logo=obsidian&logoColor=a855f7)
![Platform](https://img.shields.io/badge/platform-desktop%20%26%20mobile-7C3AED?style=flat-square)

---

## 🌟 Features

- **🔎 Auto-discovery** — Scans every markdown file in your vault for unchecked tasks (`- [ ]`)
- **📅 Smart date grouping** — Groups tasks by their due date, sorted chronologically with undated tasks at the bottom
- **🖱️ Click-to-navigate** — Click any task to open its source file at the exact line where it lives
- **⚡ Urgency indicators** — Visual icons at a glance:
  - 🔴 **Overdue** — due date is in the past
  - 🟡 **Due today** — task is due right now
  - 🟢 **Due soon** — due within the next 7 days
  - ⚪ **Later / No date** — due further out or undated
- **🗓️ Rich date format support** — Recognizes a wide variety of date formats (see below)
- **🧬 Parent chain breadcrumbs** — Nested tasks show their ancestor list items as a breadcrumb trail (e.g. _Project > Milestone > Subtask_)
- **✏️ Markdown rendering** — Task text renders with full Obsidian markdown support (bold, links, tags, etc.)
- **📂 File scope toggle** — Switch between showing tasks from **all files** or just the **current file** — right from the panel header
- **🗺️ Filename labels** — In "All files" mode, each task shows its source filename beneath it
- **⚙️ Ambiguous date setting** — Choose how to interpret ambiguous dates like `01/02/2026` (MM/DD or DD/MM)
- **🔄 Manual refresh** — One-click refresh button to rescan tasks
- **🙈 Hide Obsidian Tasks dates** — Optionally strip `📅 YYYY-MM-DD` emoji dates from the rendered task text
- **🧹 Hide due date from text** — When a task contains multiple dates, optionally hide the one used for due-date grouping while keeping the other dates visible
- **⏱️ Time Tracking** — Track time directly inside tasks with one-click Start/Stop/Finish buttons. Sessions are saved inline without cluttering your vault, and finishing summarizes total time spent (e.g. `— on Mar 30, 2026 took 1 hour and 15 minutes`).
- **🎨 Customizable urgency display** — Choose between colored emoji icons (🔴🟡🟢⚪) or clean bullet dots (•) with the task text itself colored by urgency
- **🔁 Auto-refresh** — Automatically re-render the task list when files change (create, modify, delete) or when switching active file

---

## 📦 Installation

### Manual Install

1. Download or clone this repository
2. Copy the following files into your vault's plugin folder:

```
<YourVault>/.obsidian/plugins/task-lens/
├── main.js
├── manifest.json
└── styles.css
```

3. Open Obsidian → **Settings** → **Community plugins**
4. Find **Task Lens** and toggle it **on**

> 💡 You may need to toggle off Restricted Mode to enable community plugins.

---

## 🚀 Usage

### Opening the Panel

Click the ✅ **checkmark icon** in the left ribbon to open the Task Lens panel in the right sidebar. Click the icon again to **close** the panel (toggle behavior).

### Viewing Tasks

Once the panel is open, all unchecked tasks (`- [ ]`) from your vault are scanned and displayed. Tasks are **grouped by their due date** in ascending chronological order, with undated tasks appearing at the bottom under a "No Date" group.

![Task Lens — Default view with colored urgency icons](assets/preview-default.png)

Each task displays:

- **Urgency icon** — Indicates how soon the task is due:
  - 🔴 **Overdue** — due date is in the past
  - 🟡 **Due today** — task is due right now
  - 🟢 **Due soon** — due within the next 7 days
  - ⚪ **Later / No date** — due further out or has no date
- **Task text** — Rendered with full Obsidian markdown support (bold, links, tags, checkboxes, etc.)
- **Parent chain breadcrumbs** — If the task is nested inside a list, ancestor items are shown above it as an italic breadcrumb trail (e.g. _Project > Milestone > Subtask_)
- **Filename label** — In "All files" mode, the source filename is shown beneath each task

### Navigating to Tasks

Click any task in the list to **open its source file** at the exact line where the task lives. This works regardless of file scope setting.

### Filtering Tasks

Use the **scope toggle button** in the panel header to switch between:

- **All files** — Aggregates tasks from every markdown file in the vault
- **Current file** — Shows only tasks from the currently active file

The button label updates to reflect the current mode. Click it to toggle.

### Refreshing

Hit the **Refresh** button in the panel header to rescan all tasks. Use this after editing tasks in your files.

### Opening Settings

Click the **gear icon** in the panel header to open the plugin's settings page directly. From there you can configure date formats, task source, and date display options.

---

## ⚙️ Settings

| Setting | Options | Default | Description |
|---|---|---|---|
| **Ambiguous date format** | `Month first (MM/DD)` / `Day first (DD/MM)` | `Month first` | How to interpret dates like `01/02/2026` where both parts are ≤ 12 |
| **Task source** | `All files` / `Current file only` | `All files` | Show tasks from all markdown files or only the currently open file |
| **Hide Obsidian Tasks scheduled date** | Toggle (on/off) | Off | Strip `📅 YYYY-MM-DD` emoji dates from the rendered task text in the list |
| **Hide due date from text** | Toggle (on/off) | Off | When a task contains multiple dates, hide the specific date that was used for due-date grouping while keeping the other dates visible |
| **Urgency display** | `Icons (🔴🟡🟢)` / `Dots with colored text (•)` | `Icons` | Show colored emoji icons, or use bullet dots with the task text itself colored by urgency |
| **Auto-refresh** | Toggle (on/off) | Off | Automatically re-render the task list when files change or when switching the active file |

![Task Lens — Minimal view with colored task text](assets/preview-minimal.png)

---

## 🗓️ Supported Date Formats

The plugin can extract dates from task text in the following formats:

| Format | Example | Notes |
|---|---|---|
| 📅 Emoji date | `buy milk 📅 2026-03-29` | Obsidian Tasks plugin format (highest priority) |
| Natural language | `do it today` | Supports `today`, `tomorrow`, `yesterday` |
| ISO 8601 | `2026-03-29` | `YYYY-MM-DD` |
| Slash-separated | `2026/03/29` | `YYYY/MM/DD` |
| Dot-separated | `29.03.2026` | `DD.MM.YYYY` |
| Month name (full) | `March 29, 2026` | Case-insensitive, comma optional |
| Month name (abbr) | `Mar 29, 2026` | Case-insensitive, comma optional |
| Day first + month | `29 March 2026` | Full or abbreviated month |
| US numeric | `01/29/2026` | `MM/DD/YYYY` when unambiguous |
| European numeric | `29/03/2026` | `DD/MM/YYYY` when first part > 12 |
| Ambiguous numeric | `01/02/2026` | Uses the ambiguous date format setting |
| Dash-separated | `01-02-2026` | Same rules as slash-separated |

> 💡 When no date is found, tasks are grouped under **"No Date"** and sorted last.

---

## 📁 Project Structure

```
task-aggregator/
├── main.js                  # Plugin entry point, view, settings, task engine
├── dateParser.js            # Standalone date extraction module
├── manifest.json            # Obsidian plugin manifest
├── styles.css               # Panel styling
├── assets/
│   ├── preview-default.png  # Screenshot — default icons view
│   └── preview-minimal.png  # Screenshot — minimal dots view
├── test/
│   └── dateParser.test.js   # Unit tests for date parsing
├── .prettierrc              # Code formatting config
├── .gitignore
└── README.md                # You are here 📍
```

---

## 🧪 Running Tests

The date parser has comprehensive unit tests using Node.js built-in test runner:

```bash
node --test test/dateParser.test.js
```

---

## 📜 License

MIT
