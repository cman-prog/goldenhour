import { log } from "node:console";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, resolve } from "node:path";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const lines = readFileSync(resolve(root, "docs/evidence/LOG.md"), "utf8").split(/\r?\n/);
const entries = [];
let current = null;
let fenced = false;
let template = false;

for (const line of lines) {
  if (line.startsWith("## Entry template")) template = true;
  if (line.startsWith("```")) {
    fenced = !fenced;
    if (template && !fenced) template = false;
    continue;
  }
  if (fenced || template) continue;
  const heading = line.match(/^### S-[^·]+ · .*? · stage:([a-z0-9-]+)/i);
  if (heading) {
    current = { stage: heading[1].toLowerCase(), mode: "UNKNOWN", model: "UNKNOWN", effort: "UNKNOWN", skills: [] };
    entries.push(current);
    continue;
  }
  if (!current) continue;
  const mode = line.match(/^- Mode: (.+)$/);
  if (mode) current.mode = (mode[1].match(/\b(plan|goal|standard|review|exec|ultra)\b/i) || ["UNKNOWN"])[0].toLowerCase();
  const model = line.match(/^- Model \/ effort: (.+)$/);
  if (model) {
    // A comparison can record several settings in one session. Count it once.
    const settings = [...model[1].matchAll(/`([^`/]+?)\s*\/\s*([^`/]+)`/g)];
    if (settings.length > 1) {
      current.model = [...new Set(settings.map((item) => item[1].trim()))].join(" + ");
      current.effort = [...new Set(settings.map((item) => item[2].trim()))].join(" + ");
    } else {
      const parts = model[1].replace(/`/g, "").split(" (")[0].trim().split(/\s*\/\s*/, 2);
      current.model = parts[0] || "UNKNOWN";
      current.effort = (parts[1] || "UNKNOWN").replace(/[.,].*$/, "").trim();
    }
  }
  const skills = line.match(/^- Skills: (.+)$/);
  if (skills && !/^(none|unknown)\.?$/i.test(skills[1].trim())) {
    for (const item of skills[1].matchAll(/[$@][a-z0-9-]+(?::[a-z0-9-]+)*|\breview-agent\b/gi)) current.skills.push(item[0].replace(/^@/, "$").replace(/^(?!\$)/, "$"));
  }
}

const count = (items) => {
  const result = {};
  for (const item of items) result[item] = (result[item] || 0) + 1;
  return Object.fromEntries(Object.entries(result).sort(([a], [b]) => a.localeCompare(b)));
};
log(JSON.stringify({
  sessions: entries.length,
  sessionsByStage: count(entries.map((entry) => entry.stage)),
  modelCounts: count(entries.map((entry) => entry.model)),
  effortCounts: count(entries.map((entry) => entry.effort)),
  modelEffortCounts: count(entries.map((entry) => entry.model + " / " + entry.effort)),
  modes: count(entries.map((entry) => entry.mode)),
  skills: count(entries.flatMap((entry) => entry.skills)),
}, null, 2));
