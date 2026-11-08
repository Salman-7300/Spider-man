#!/bin/bash
export PLAYWRIGHT_CHROMIUM="C:/Program Files/Google/Chrome/Application/chrome.exe"
T=/c/Users/Salma/Projects/City-Swing-Blender/art/blender-nextgen/tools/leistung-gegner.cjs
O=/c/Users/Salma/Projects/nextgen-messung/gegner; mkdir -p $O; : > $O/_log.txt
for r in 1 2 3; do for v in A:City-Swing-Referenz B:City-Swing-V-Enf1 C:City-Swing-V-Enf2 D:City-Swing-V-Enf2Held; do
  k=${v%%:*}; w=${v#*:}; echo "$(date +%T) start $k$r" >> $O/_log.txt
  timeout 900 node $T /c/Users/Salma/Projects/$w $O/$k$r.json > $O/$k$r.out 2>&1; echo "$(date +%T) ende $k$r exit $?" >> $O/_log.txt
done; done
