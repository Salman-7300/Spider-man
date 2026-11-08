#!/bin/bash
# Isolierte Leistungsreihe: 4 Varianten, abwechselnd, 3 Runden, streng nacheinander.
export PLAYWRIGHT_CHROMIUM="C:/Program Files/Google/Chrome/Application/chrome.exe"
T=/c/Users/Salma/Projects/City-Swing-Blender/art/blender-nextgen/tools/leistung-varianten.cjs
O=/c/Users/Salma/Projects/nextgen-messung/reihe; mkdir -p $O; : > $O/_log.txt
for r in 1 2 3; do
  for v in A:City-Swing-Referenz B:City-Swing-V-Enf1 C:City-Swing-V-Enf2 D:City-Swing-V-Enf2Held; do
    k=${v%%:*}; w=${v#*:}
    echo "$(date +%T) start $k$r $w" >> $O/_log.txt
    timeout 2400 node $T /c/Users/Salma/Projects/$w $O/$k$r.json > $O/$k$r.out 2>&1
    echo "$(date +%T) ende $k$r exit $?" >> $O/_log.txt
  done
done
