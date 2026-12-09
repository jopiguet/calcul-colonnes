#!/usr/bin/env bash
# Runs a backtest (stage c3b, c3c or e) for one configuration in batches of six origins
# per process (memory grows with each fit in one JAX process); resumes from the
# per-origin output.  Usage: scripts/run_component_backtests.sh c3c full
set -euo pipefail
stage="$1"
config="$2"
if [ "$stage" = "e" ]; then
  script="analysis/models/e_validation.py"
  parts="data/reference/simulation/validation_parts/e_validation_${config}.csv"
else
  script="analysis/models/${stage}_components.py"
  parts="data/reference/component_model/backtest_parts/${stage}_scores_${config}.csv"
fi
for _ in $(seq 1 10); do
  python "$script" backtest "$config" 6
  if [ -f "$parts" ] && [ "$(cut -d, -f2 "$parts" | tail -n +2 | sort -u | wc -l)" -ge 36 ]; then
    break
  fi
done
