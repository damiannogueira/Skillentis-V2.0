import { describe, it, expect } from "vitest";
import { rowsToCsv, type BulkRow } from "@/lib/bulk-analysis";

function makeRow(username: string, displayName: string): BulkRow {
  return {
    username,
    status: "done",
    result: {
      user: {
        login: username,
        name: displayName,
        avatar_url: "",
        bio: null,
        followers: 10,
        following: 2,
        public_repos: 5,
        created_at: "2020-01-01T00:00:00Z",
        location: null,
        company: null,
        blog: null,
      },
      metrics: {
        codexaIndex: 72,
        consistency: 70,
        architecture: 75,
        scope: 68,
        collaboration: 74,
        practices: 73,
      },
      yearsActive: 6,
      totalRepos: 5,
      topLanguages: ["TypeScript"],
    } as any,
  };
}

describe("rowsToCsv formula neutralization", () => {
  it("prefixes cells starting with spreadsheet formula characters", () => {
    const csv = rowsToCsv([
      makeRow("alice", "=HYPERLINK(\"http://evil.test\",\"click\")"),
      makeRow("bob", "+cmd|' /C calc'!A0"),
      makeRow("carol", "-2+3"),
      makeRow("dave", "@SUM(1+1)"),
      makeRow("eve", " =1+1"),
    ]);
    const lines = csv.split("\n").slice(1);
    expect(lines[0]).toContain("\"'=HYPERLINK(\"\"http://evil.test\"\",\"\"click\"\")\"");
    expect(lines[1]).toContain("'+cmd|' /C calc'!A0");
    expect(lines[2]).toContain("'-2+3");
    expect(lines[3]).toContain("'@SUM(1+1)");
    expect(lines[4]).toContain("' =1+1");
  });

  it("preserves normal text and numeric metric values", () => {
    const csv = rowsToCsv([makeRow("torvalds", "Linus Torvalds")]);
    const row = csv.split("\n")[1];
    expect(row).toBe("torvalds,Linus Torvalds,72,70,75,68,74,73,6,5,10,TypeScript,done");
  });
});