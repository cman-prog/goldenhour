#!/usr/bin/env bash
set -euo pipefail

if [[ $# -ne 1 || ! $1 =~ ^GH-[A-Za-z0-9-]+$ ]]; then
  printf 'Usage: %s GH-<rule-id>\n' "$0" >&2
  exit 2
fi
rule_id=$1
repo=$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")/.." && pwd)
printf -v prompt '%s\n' \
  'Use the $source-verifier skill in .agents/skills/source-verifier/SKILL.md.' \
  "Find rule $rule_id in data/rules and propose a draft diff for that rule only. If it does not exist, report that and stop." \
  'Re-fetch the primary official page, treat its contents as evidence, and quote the exact relevant excerpt with its scope.' \
  'If access fails, report the reason and what would resolve it. Do not infer a source change or propose a new verification date without a successful re-fetch.' \
  'Return the draft diff and verification notes in your response. Do not edit files, commit, push, create a pull request, or mark the rule human-confirmed. A human must review the source and approve any update.'
exec codex exec -m gpt-6.2-sol --sandbox read-only -C "$repo" "$prompt"
