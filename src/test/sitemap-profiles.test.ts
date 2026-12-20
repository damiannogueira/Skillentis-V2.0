import { describe, expect, it, vi } from "vitest";
import { publicSitemapUsernames } from "@/lib/sitemap-profiles";

describe("public sitemap profiles", () => {
  it("omits profiles whose public lookup has no accessible analysis", async () => {
    const lookup = vi.fn(async (username: string) => username === "torvalds" ? { user: { login: username } } : null);
    expect(await publicSitemapUsernames([{ username: "torvalds" }, { username: "private-user" }], lookup)).toEqual(["torvalds"]);
  });

  it("deduplicates case-insensitively and rejects invalid usernames", async () => {
    const lookup = vi.fn(async () => ({ user: {} }));
    expect(await publicSitemapUsernames([{ username: "Torvalds" }, { username: "torvalds" }, { username: "a/../../x" }], lookup)).toEqual(["torvalds"]);
    expect(lookup).toHaveBeenCalledTimes(1);
  });

  it("does not invent a demo entry when no public candidates exist", async () => {
    const lookup = vi.fn();
    expect(await publicSitemapUsernames([], lookup)).toEqual([]);
    expect(lookup).not.toHaveBeenCalled();
  });
});