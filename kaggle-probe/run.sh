#!/usr/bin/env bash
# Pushes probe.py to Kaggle as a PRIVATE script with a GPU, waits, prints only the PROBE lines.
# The repository is public: the Kaggle user name is masked and raw CLI output is filtered.
set -uo pipefail
cd "$(dirname "$0")"
[ -n "${KAGGLE_API_TOKEN:-}" ] || { echo "Secret KAGGLE_API_TOKEN is empty or missing"; exit 1; }

U=$(python -c 'from kaggle.api.kaggle_api_extended import KaggleApi as A; a=A(); a.authenticate(); print("@@"+(a.config_values.get("username") or ""))' 2>/dev/null | sed -n 's/^@@//p')
[ -n "$U" ] || { echo "Kaggle did not accept the token"; exit 1; }
echo "::add-mask::$U"
echo "Token accepted"
hide() { sed -e "s|$U|<user>|g" -e 's/KGAT_[0-9A-Za-z]*/<token>/g'; }

kaggle quota 2>&1 | hide

K="$U/toquebook-gpu-probe"
work=$(mktemp -d)
cp probe.py "$work/"
cat > "$work/kernel-metadata.json" <<JSON
{"id": "$K", "title": "toquebook-gpu-probe", "code_file": "probe.py", "language": "python",
 "kernel_type": "script", "is_private": true, "enable_gpu": true, "enable_internet": false}
JSON
push=$(kaggle kernels push -p "$work" -t 600 --accelerator NvidiaTeslaT4 2>&1); rc=$?
echo "$push" | hide
[ $rc -eq 0 ] && ! grep -qi 'error' <<<"$push" || { echo "Kaggle refused the run"; exit 1; }

for i in $(seq 60); do
  sleep 20
  s=$(kaggle kernels status "$K" 2>&1 | hide)
  echo "$s"
  grep -qiE 'complete|error|cancel' <<<"$s" && break
done
kaggle kernels output "$K" -p "$work/out" >/dev/null 2>&1
grep -rhoE 'PROBE [^"\\]*' "$work/out" | hide || { echo "No probe output"; exit 1; }
grep -rq 'PROBE cuda: True' "$work/out" || { echo "No GPU was given (check phone verification)"; exit 1; }
