#!/usr/bin/env bash
# Copies every Claude Code session file of this project into prompts/.
# Text is left as it was, except that personal data is redacted:
#   - the words you pass (email names, account names, secrets) and personal gmail addresses
#   - screenshots of the author's desktop (.webp images), which show unrelated private things
#   - attached PDF files, which belong to the company that set the assessment
# Usage: scripts/export-chat-history.sh <word-to-redact> [<word-to-redact> ...]
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
SESSIONS="${SESSION_DIR:-$(ls -d "$HOME"/.claude/projects/*scratch-2026-12-11-650bfe | head -1)}"

python3 - "$SESSIONS" "$ROOT/prompts" "$@" <<'PY'
import glob, json, os, re, sys
src_dir, out_dir, words = sys.argv[1], sys.argv[2], sys.argv[3:]
if not words:
    sys.exit("Pass at least one word to redact")
# A secret given by its first characters is redacted to its end, not just the part passed.
def to_regex(word):
    return re.escape(word) + ('[0-9a-f]*' if re.fullmatch(r'[0-9a-f]{8,}', word) else '')
pattern = re.compile('|'.join(to_regex(w) for w in sorted(words, key=len, reverse=True)) + r'|[A-Za-z0-9._%+-]+@gmail\.com', re.I)
files = sorted(glob.glob(os.path.join(src_dir, '*.jsonl')))
rows = {f: [json.loads(line) for line in open(f)] for f in files}

def walk(node):
    if isinstance(node, dict):
        yield node
        for value in node.values():
            yield from walk(value)
    elif isinstance(node, list):
        for value in node:
            yield from walk(value)

# Reads of a pasted screenshot return the same picture, possibly re-encoded.
screenshot_reads = {d['id'] for r in rows.values() for d in walk(r)
                    if d.get('type') == 'tool_use' and str((d.get('input') or {}).get('file_path', '')).endswith('.webp')}

def is_screenshot(d):
    return 'image/webp' in (d.get('media_type'), d.get('type'))

def blank(node):
    for d in walk(node):
        if d.get('type') == 'tool_result' and d.get('tool_use_id') in screenshot_reads:
            d['content'] = '[screenshot redacted: shows private information]'
    for d in walk(node):
        if d.get('type') == 'document':
            d.clear()
            d.update(type='text', text='[PDF removed: company document]')
        elif d.get('type') == 'pdf' and isinstance(d.get('file'), dict):
            d['file']['base64'] = ''
    for d in walk(node):
        for key, value in list(d.items()):
            if isinstance(value, dict) and value.get('type') == 'base64' and is_screenshot(value):
                d.clear()
                d.update(type='text', text='[screenshot redacted: shows private information]')
                break
            if key == 'base64' and is_screenshot(d):
                d[key] = ''

for number, f in enumerate(sorted(files, key=lambda f: next((r['timestamp'] for r in rows[f] if r.get('timestamp')), '')), 1):
    out = os.path.join(out_dir, f'claude-code-session-{number}-{os.path.basename(f)[:8]}.jsonl')
    with open(out, 'w') as o:
        for row in rows[f]:
            result = row.get('toolUseResult')
            content = (row.get('message') or {}).get('content') if isinstance(row.get('message'), dict) else None
            if isinstance(content, list) and any(isinstance(b, dict) and b.get('tool_use_id') in screenshot_reads for b in content) and result:
                row['toolUseResult'] = '[screenshot redacted]'
            blank(row)
            line = pattern.sub('[REDACTED]', json.dumps(row, ensure_ascii=False, separators=(',', ':')))
            json.loads(line)  # every line must still be valid JSON
            o.write(line + '\n')
    print(f'Wrote {len(rows[f])} lines to {os.path.basename(out)}')
PY
