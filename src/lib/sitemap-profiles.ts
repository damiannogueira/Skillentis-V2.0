import { isValidGithubUsername } from "./github-username";

// Only candidates already approved by the public leaderboard are checked.
// The profile RPC is the final visibility/content authority, not raw job rows.
export async function publicSitemapUsernames(
  candidates: { username: string }[],
  readPublicAnalysis: (username: string) => Promise<unknown>,
): Promise<string[]> {
  const usernames = [...new Set(candidates
    .filter((row) => typeof row.username === "string" && isValidGithubUsername(row.username))
    .map((row) => row.username.toLowerCase()))].slice(0, 50);
  const available: string[] = [];
  for (let offset = 0; offset < usernames.length; offset += 5) {
    const batch = usernames.slice(offset, offset + 5);
    const results = await Promise.all(batch.map(readPublicAnalysis));
    batch.forEach((username, index) => {
      if (results[index]) available.push(username);
    });
  }
  return available;
}