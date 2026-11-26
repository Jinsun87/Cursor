import { describe, expect, it } from "vitest";
import { buildIssue, FIRST_ISSUE_DATE, issueDatesUntil, issueNumber, nextIssueDate, renderIssueHtml } from "./issue";

describe("newsletter issues", () => {
  it("numbers Sundays from the first issue and rejects other days", () => {
    expect(issueNumber(FIRST_ISSUE_DATE)).toBe(1);
    expect(issueNumber("2026-12-06")).toBe(2);
    expect(issueNumber("2026-12-07")).toBeNull();
    expect(issueNumber("2026-11-22")).toBeNull();
    expect(issueNumber("nonsense")).toBeNull();
  });

  it("finds the coming Sunday", () => {
    expect(nextIssueDate(new Date("2026-11-28T09:00:00Z"))).toBe("2026-11-29");
    expect(nextIssueDate(new Date("2026-11-29T09:00:00Z"))).toBe("2026-11-29");
    expect(nextIssueDate(new Date("2026-11-30T09:00:00Z"))).toBe("2026-12-06");
  });

  it("lists past issues newest first", () => {
    expect(issueDatesUntil(new Date("2026-11-28T00:00:00Z"))).toEqual([]);
    expect(issueDatesUntil(new Date("2026-12-07T00:00:00Z"))).toEqual(["2026-12-06", "2026-11-29"]);
  });

  it("builds varied, complete issues with tracked absolute links", () => {
    const issues = Array.from({ length: 12 }, (_, i) => {
      const d = new Date(`${FIRST_ISSUE_DATE}T00:00:00Z`);
      d.setUTCDate(d.getUTCDate() + 7 * i);
      return buildIssue(d.toISOString().slice(0, 10))!;
    });
    expect(new Set(issues.map((i) => i.chapter.label)).size).toBe(12);
    expect(new Set(issues.map((i) => i.story.title)).size).toBeGreaterThan(8);
    for (const issue of issues) {
      expect(issue.verse.text.length).toBeGreaterThan(10);
      expect(issue.chapter.excerpt.length).toBeGreaterThan(40);
      const html = renderIssueHtml(issue);
      expect(html).toContain("https://lampstandbible.com/images/");
      expect(html).toContain(`utm_campaign=issue-${issue.number}`);
      expect(html).not.toMatch(/src="\//);
    }
  });
});
