#!/usr/bin/env bash
# Writes what is left on the GPU services to out/limits.txt. Never prints a token.
mkdir -p out
{
  echo "== Checked $(date -u '+%F %H:%M UTC')"
  echo "== Hugging Face ZeroGPU"
  python - <<'PY'
try:
    from huggingface_hub import get_zero_gpu_quota
    q = get_zero_gpu_quota()
    print(f"left {q.remaining/60:.1f} of {q.base/60:.0f} min, resets {q.resets_at}")
except Exception as e:
    print("check failed:", type(e).__name__)
PY
  echo "== Modal, this month (free credit is 30 USD a month)"
  if [ -n "${MODAL_TOKEN_ID:-}" ]; then modal billing summary 2>&1; else echo "check failed: no token"; fi
} > out/limits.txt
