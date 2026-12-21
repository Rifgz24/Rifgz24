import fs from "node:fs";
import path from "node:path";

const username = process.env.GITHUB_USER || "Rifgz24";
const token = process.env.GITHUB_TOKEN || "";
const readmePath = path.resolve("README.md");

const headers = {
  Accept: "application/vnd.github+json",
  "User-Agent": `${username}-profile-sync`,
};
if (token) {
  headers.Authorization = `Bearer ${token}`;
}

const url = `https://api.github.com/users/${encodeURIComponent(username)}/repos?sort=pushed&direction=desc&per_page=10&type=owner`;

const res = await fetch(url, { headers });
if (!res.ok) {
  console.error(`GitHub API error: ${res.status} ${res.statusText}`);
  process.exit(1);
}

const repos = await res.json();
const filtered = repos
  .filter((r) => !r.fork && !r.private && r.name.toLowerCase() !== username.toLowerCase())
  .slice(0, 5);

if (filtered.length === 0) {
  console.log("No public non-profile repositories returned; leaving README unchanged.");
  process.exit(0);
}

const escapeCell = (str) => String(str || "Repository updated").replace(/\|/g, "\\|").replace(/\r?\n/g, " ").trim();

const rows = filtered.map((r) => {
  const pushedDate = (r.pushed_at || r.updated_at || "").slice(0, 10) || "Unknown";
  const lang = r.language || "Plain";
  const note = escapeCell(r.description || "Repository updated");
  return `| ${pushedDate} | [${username}/${r.name}](${r.html_url}) | ${lang} | ${note} |`;
});

const table = [
  "| Updated (UTC) | Repository | Language | Notes |",
  "| --- | --- | --- | --- |",
  ...rows,
].join("\n");

const readme = fs.readFileSync(readmePath, "utf8");
const startMarker = "<!-- ACTIVITY:START -->";
const endMarker = "<!-- ACTIVITY:END -->";

const startIdx = readme.indexOf(startMarker);
const endIdx = readme.indexOf(endMarker);

if (startIdx === -1 || endIdx === -1 || endIdx <= startIdx) {
  console.error("Activity markers not found in README.md");
  process.exit(1);
}

const updated =
  readme.slice(0, startIdx + startMarker.length) +
  "\n" +
  table +
  "\n" +
  readme.slice(endIdx);

if (updated !== readme) {
  fs.writeFileSync(readmePath, updated, "utf8");
  console.log(`Updated README.md with ${filtered.length} recent repositories.`);
} else {
  console.log("README.md activity table is already up to date.");
}
