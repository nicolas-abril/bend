#!/bin/bash
# mk.sh OUT : INTEGRATION.md from an/, sweeps.jsonl, prose.md, changes.md
cd ~/Software/bend-opt-results/consolidate/doc
NODES=120 TOK="232122 65998 35356 35325" RERUN="The 15 jobs with a cell whose σ passed 5% of its median (15% under 20 ms) ran a second time, and the second is the one kept." \
  python3 tools/make_doc.py an sweeps.jsonl prose.md changes.md "$1"
