#!/usr/bin/env bash
set -euo pipefail
echo "=== $(pwd) ==="
echo
echo "--- Git ---"
git status --short 2>/dev/null || echo "(pa gen git)"
echo
echo "--- Estrikti (pwofondè 1) ---"
ls -la
echo
echo "--- package.json scripts ---"
for d in backend web widget; do
  if [ -f "$d/package.json" ]; then
    echo "[$d]"
    node -e "const p=require('./$d/package.json');console.log(' ',p.name,p.version);Object.entries(p.scripts||{}).forEach(([k,v])=>console.log('  ',k,'→',v))" 2>/dev/null || head -20 "$d/package.json"
  fi
done
echo
echo "--- Dènye fichye modifye ---"
find . -type f -not -path '*/node_modules/*' -not -path '*/.git/*' -printf '%TY-%Tm-%Td %TH:%TM  %p\n' 2>/dev/null | sort -r | head -10
