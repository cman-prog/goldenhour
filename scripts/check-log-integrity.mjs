import console from "node:console";
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import process from "node:process";
import { fileURLToPath } from "node:url";
import { dirname, resolve } from "node:path";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");

export function parseExceptions(markdown) {
  const exceptions = new Map();
  for (const line of markdown.split(/\r?\n/)) {
    const match = line.match(/^\|\s*`([0-9a-f]{7,40})`\s*\|\s*(.*?)\s*\|$/i);
    if (match) exceptions.set(match[1].toLowerCase(), match[2]);
  }
  return exceptions;
}

export function inspectLog(log, history, exceptions) {
  const missing = new Set();
  const accepted = new Map();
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
    const candidates = [
      ...[...line.matchAll(/\b(?=[0-9a-f]{7,40}\b)(?=[0-9a-f]*[a-f])[0-9a-f]{7,40}\b/gi)].map((match) => match[0]),
      ...[...line.matchAll(/`(\d{7,40})`/g)].map((match) => match[1]),
    ];
    for (const candidate of candidates) {
      const sha = candidate.toLowerCase();
      if (/^00000\d{5}$/.test(sha)) continue;
      if (history.some((commit) => commit.startsWith(sha))) continue;
      if (exceptions.has(sha)) accepted.set(sha, exceptions.get(sha));
      else missing.add(sha);
    }
  }
  return { missing: [...missing], accepted: [...accepted] };
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const log = readFileSync(resolve(root, "docs/evidence/LOG.md"), "utf8");
  const exceptionText = readFileSync(resolve(root, "docs/evidence/integrity-exceptions.md"), "utf8");
  const history = execFileSync("git", ["rev-list", "--all"], { cwd: root, encoding: "utf8" }).trim().split(/\s+/).filter(Boolean);
  const result = inspectLog(log, history, parseExceptions(exceptionText));
  for (const [sha, reason] of result.accepted) console.log("accepted exception: " + sha + " (" + reason + ")");
  if (result.missing.length) {
    console.error("Missing commit SHA(s) from git history: " + result.missing.join(", "));
    process.exitCode = 1;
  } else {
    console.log("Log integrity passed. Checked SHA references against " + history.length + " commits.");
  }
}
