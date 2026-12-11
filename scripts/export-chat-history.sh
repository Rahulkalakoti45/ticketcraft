#!/usr/bin/env bash
# Copies this project's Claude Code session history into prompts/, unedited
# except for redacting the words you pass (email names, secrets) everywhere.
# Usage: scripts/export-chat-history.sh <word-to-redact> [<word-to-redact> ...]
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
SESSION="${SESSION_FILE:-$(ls -t "$HOME"/.claude/projects/*scratch-2026-12-11-650bfe/4c186025-1920-412f-9d49-8895dba5d2cc.jsonl | head -1)}"
OUT="$ROOT/prompts/claude-code-session-2026-12-11.jsonl"

python3 - "$SESSION" "$OUT" "$@" <<'PY'
import json, re, sys
src, out, words = sys.argv[1], sys.argv[2], sys.argv[3:]
if not words:
    sys.exit("Pass at least one word to redact")
pattern = re.compile('|'.join(re.escape(w) for w in words))
lines = 0
with open(src) as f, open(out, 'w') as o:
    for line in f:
        line = pattern.sub('[REDACTED]', line)
        json.loads(line)  # every line must still be valid JSON
        o.write(line)
        lines += 1
print(f"Wrote {lines} lines to {out}")
PY
