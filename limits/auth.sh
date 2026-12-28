#!/usr/bin/env bash
# Finds the ak- and as- strings in two secrets saved in any order, masks them, passes them on. Never prints them.
set -euo pipefail
all="${S1:-} ${S2:-}"
id=$(grep -oE 'ak-[A-Za-z0-9_-]+' <<<"$all" | head -1 || true)
sec=$(grep -oE 'as-[A-Za-z0-9_-]+' <<<"$all" | head -1 || true)
[ -n "$id" ] && echo "::add-mask::$id"
[ -n "$sec" ] && echo "::add-mask::$sec"
echo "first secret set: $([ -n "${S1:-}" ] && echo yes || echo NO), second secret set: $([ -n "${S2:-}" ] && echo yes || echo NO)"
echo "ak- part (token id): $([ -n "$id" ] && echo found || echo MISSING), as- part (token secret): $([ -n "$sec" ] && echo found || echo MISSING)"
[ -n "$id" ] && [ -n "$sec" ] || exit 1
echo "lengths: id ${#id}, secret ${#sec}"
{ echo "MODAL_TOKEN_ID=$id"; echo "MODAL_TOKEN_SECRET=$sec"; } >> "$GITHUB_ENV"
