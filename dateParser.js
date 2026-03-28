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

/**
 * Extract a date from task text and normalize it to YYYY-MM-DD.
 *
 * @param {string} text  The task text to scan.
 * @param {{ monthFirst?: boolean }} [options]
 *   monthFirst — When true, ambiguous dates like 01/02/2026 are interpreted as
 *                MM/DD/YYYY (US convention). When false, as DD/MM/YYYY (European).
 *                Defaults to true.
 * @returns {string} The normalized date string, or "No Date".
 */
function extractDate(text, options = {}) {
    const monthFirst = options.monthFirst !== false; // default true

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
        new RegExp(
            `\\b(${MONTH_PATTERN})\\s+(\\d{1,2}),?\\s+(\\d{4})\\b`,
            "i",
        ),
    );
    if (match) {
        const m = MONTHS[match[1].toLowerCase()];
        const d = match[2].padStart(2, "0");
        return normalize(match[3], m, d);
    }

    // DD Month YYYY  (e.g. 29 March 2026  or  29 Mar 2026)
    match = text.match(
        new RegExp(
            `\\b(\\d{1,2})\\s+(${MONTH_PATTERN})\\s+(\\d{4})\\b`,
            "i",
        ),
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
        if (first > 12) return normalize(year, match[2], match[1]); // DD/MM/YYYY
        if (second > 12) return normalize(year, match[1], match[2]); // MM/DD/YYYY
        // Both ≤ 12 — use preference
        if (monthFirst) return normalize(year, match[1], match[2]); // MM/DD/YYYY
        return normalize(year, match[2], match[1]); // DD/MM/YYYY
    }

    return "No Date";
}

module.exports = { MONTHS, normalize, extractDate, MONTH_PATTERN };
