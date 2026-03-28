# ✅ Task Aggregator for Obsidian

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

---

## 📦 Installation

### Manual Install

1. Download or clone this repository
2. Copy the following files into your vault's plugin folder:

```
<YourVault>/.obsidian/plugins/task-aggregator/
├── main.js
├── manifest.json
└── styles.css
```

3. Open Obsidian → **Settings** → **Community plugins**
4. Find **Task Aggregator** and toggle it **on**

> 💡 You may need to toggle off Restricted Mode to enable community plugins.

---

## 🚀 Usage

1. Click the ✅ **checkmark icon** in the left ribbon to open the Task Aggregator panel
2. Tasks appear grouped by date, with urgency icons indicating priority
3. **Click any task** to navigate directly to its location in the source file
4. Use the **All files / Current file** toggle button to filter the view
5. Hit **Refresh** to rescan after making changes

---

## ⚙️ Settings

| Setting | Options | Default | Description |
|---|---|---|---|
| **Ambiguous date format** | `Month first (MM/DD)` / `Day first (DD/MM)` | `Month first` | How to interpret dates like `01/02/2026` where both parts are ≤ 12 |
| **Task source** | `All files` / `Current file only` | `All files` | Show tasks from all markdown files or only the currently open file |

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
