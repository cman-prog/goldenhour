import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, resolve } from "node:path";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const log = readFileSync(resolve(root, "docs/evidence/LOG.md"), "utf8");
const history = execFileSync("git", ["rev-list", "--all"], { cwd: root, encoding: "utf8" }).trim().split(/\s+/).filter(Boolean);
const missing = new Set();
let fenced = false;
let template = false;

for (const line of log.split(/\r?\n/)) {
  if (line.startsWith("## Entry template")) template = true;
  if (line.startsWith("```")) {
    fenced = !fenced;
    if (template && !fenced) template = false;
    continue;
  }
  if (fenced || template) continue;
  for (const match of line.matchAll(/\b(?=[0-9a-f]{7,40}\b)(?=[0-9a-f]*[a-f])[0-9a-f]{7,40}\b/gi)) {
    const sha = match[0].toLowerCase();
    if (/^00000\d{5}$/.test(sha)) continue;
    if (!history.some((commit) => commit.startsWith(sha))) missing.add(sha);
  }
}

if (missing.size) {
  console.error("Missing commit SHA(s) from git history: " + [...missing].join(", "));
  process.exitCode = 1;
} else {
  console.log("Log integrity passed. Checked SHA references against " + history.length + " commits.");
}
