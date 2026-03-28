const { describe, it } = require("node:test");
const assert = require("node:assert/strict");
const { extractDate } = require("../dateParser");

// ── Helpers ──────────────────────────────────────────────────────────────────

function today() {
    const d = new Date();
    return [
        d.getFullYear(),
        String(d.getMonth() + 1).padStart(2, "0"),
        String(d.getDate()).padStart(2, "0"),
    ].join("-");
}

function tomorrow() {
    const d = new Date();
    d.setDate(d.getDate() + 1);
    return [
        d.getFullYear(),
        String(d.getMonth() + 1).padStart(2, "0"),
        String(d.getDate()).padStart(2, "0"),
    ].join("-");
}

function yesterday() {
    const d = new Date();
    d.setDate(d.getDate() - 1);
    return [
        d.getFullYear(),
        String(d.getMonth() + 1).padStart(2, "0"),
        String(d.getDate()).padStart(2, "0"),
    ].join("-");
}

// ── Tests ────────────────────────────────────────────────────────────────────

describe("extractDate — unambiguous formats", () => {
    it("parses YYYY-MM-DD", () => {
        assert.equal(extractDate("due 2026-03-29"), "2026-03-29");
    });

    it("parses YYYY/MM/DD", () => {
        assert.equal(extractDate("due 2026/03/29"), "2026-03-29");
    });

    it("parses DD.MM.YYYY", () => {
        assert.equal(extractDate("due 29.03.2026"), "2026-03-29");
    });

    it("parses Obsidian Tasks emoji format 📅 YYYY-MM-DD", () => {
        assert.equal(extractDate("buy milk 📅 2026-03-29"), "2026-03-29");
    });

    it("parses full month name — Month DD, YYYY", () => {
        assert.equal(extractDate("due March 29, 2026"), "2026-03-29");
    });

    it("parses abbreviated month — Mon DD, YYYY", () => {
        assert.equal(extractDate("due Mar 29, 2026"), "2026-03-29");
    });

    it("parses full month name — DD Month YYYY", () => {
        assert.equal(extractDate("due 29 March 2026"), "2026-03-29");
    });

    it("parses abbreviated month — DD Mon YYYY", () => {
        assert.equal(extractDate("due 29 Mar 2026"), "2026-03-29");
    });

    it("is case-insensitive for month names", () => {
        assert.equal(extractDate("due march 29, 2026"), "2026-03-29");
        assert.equal(extractDate("due 29 MARCH 2026"), "2026-03-29");
    });

    it("month name without comma works", () => {
        assert.equal(extractDate("due Mar 29 2026"), "2026-03-29");
    });
});

describe("extractDate — natural language", () => {
    it("resolves 'today'", () => {
        assert.equal(extractDate("do it today"), today());
    });

    it("resolves 'tomorrow'", () => {
        assert.equal(extractDate("do it tomorrow"), tomorrow());
    });

    it("resolves 'yesterday'", () => {
        assert.equal(extractDate("was due yesterday"), yesterday());
    });

    it("is case-insensitive", () => {
        assert.equal(extractDate("do it TODAY"), today());
        assert.equal(extractDate("do it Tomorrow"), tomorrow());
    });
});

describe("extractDate — ambiguous formats, monthFirst: true (default)", () => {
    it("treats 01/02/2026 as MM/DD (Jan 2)", () => {
        assert.equal(extractDate("due 01/02/2026"), "2026-01-02");
    });

    it("treats 03-15-2026 as MM/DD (Mar 15)", () => {
        assert.equal(extractDate("due 03-15-2026"), "2026-03-15");
    });

    it("disambiguates when first > 12 (DD/MM)", () => {
        assert.equal(extractDate("due 29/03/2026"), "2026-03-29");
    });

    it("disambiguates when second > 12 (MM/DD)", () => {
        assert.equal(extractDate("due 01/29/2026"), "2026-01-29");
    });

    it("explicit monthFirst: true matches default", () => {
        assert.equal(
            extractDate("due 01/02/2026", { monthFirst: true }),
            extractDate("due 01/02/2026"),
        );
    });
});

describe("extractDate — ambiguous formats, monthFirst: false", () => {
    it("treats 01/02/2026 as DD/MM (Feb 1)", () => {
        assert.equal(
            extractDate("due 01/02/2026", { monthFirst: false }),
            "2026-02-01",
        );
    });

    it("treats 03-15-2026 the same (second > 12, always MM/DD)", () => {
        assert.equal(
            extractDate("due 01-15-2026", { monthFirst: false }),
            "2026-01-15",
        );
    });

    it("treats 29/03/2026 as DD/MM regardless of setting", () => {
        assert.equal(
            extractDate("due 29/03/2026", { monthFirst: false }),
            "2026-03-29",
        );
        assert.equal(
            extractDate("due 29/03/2026", { monthFirst: true }),
            "2026-03-29",
        );
    });

    it("treats 01/02/2026 via dash as DD/MM (Feb 1)", () => {
        assert.equal(
            extractDate("due 01-02-2026", { monthFirst: false }),
            "2026-02-01",
        );
    });
});

describe("extractDate — edge cases", () => {
    it("returns 'No Date' when no date is present", () => {
        assert.equal(extractDate("just a plain task"), "No Date");
    });

    it("returns 'No Date' for empty string", () => {
        assert.equal(extractDate(""), "No Date");
    });

    it("extracts date from task with other text and markdown", () => {
        assert.equal(
            extractDate("- [ ] **Buy** [[milk]] from store 2026-03-29"),
            "2026-03-29",
        );
    });

    it("prefers 📅 format over bare ISO when both present", () => {
        assert.equal(
            extractDate("2025-01-01 📅 2026-12-25"),
            "2026-12-25",
        );
    });

    it("extracts earliest-appearing date when multiple ISO dates exist", () => {
        // YYYY-MM-DD regex matches the first occurrence
        assert.equal(
            extractDate("from 2026-01-15 to 2026-03-29"),
            "2026-01-15",
        );
    });

    it("normalizes single-digit day/month in named-month formats", () => {
        assert.equal(extractDate("due Mar 1, 2026"), "2026-03-01");
        assert.equal(extractDate("due 1 Mar 2026"), "2026-03-01");
    });
});
