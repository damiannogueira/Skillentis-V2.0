import { describe, it, expect } from "vitest";
import { signupRedirect } from "@/lib/signup-redirect";

describe("signupRedirect", () => {
  it("sends links from the private editor preview to the public site", () => {
    expect(signupRedirect("https://id-preview--abc.lovable.app", "/", "es")).toMatch(/^https:\/\/skillentisapp\.com\/auth\/callback\?/);
  });
  it("keeps the public site origin", () => {
    expect(signupRedirect("https://www.skillentisapp.com", "/", "en")).toMatch(/^https:\/\/www\.skillentisapp\.com\/auth\/callback\?/);
  });
  it("drops external redirect targets", () => {
    const u = new URL(signupRedirect("https://skillentisapp.com", "//evil.com", "es"));
    expect(u.searchParams.get("redirect")).toBe("/");
  });
});
