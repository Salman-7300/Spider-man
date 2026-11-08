#!/bin/bash
# Bewegungs-Pruefstaende isoliert und streng nacheinander: je Test erst Referenz (f4f2b2b), dann Integration.
# Gleicher Keim (Standard der Pruefstaende), gleiche Maschine, nichts parallel.
export PLAYWRIGHT_CHROMIUM="C:/Program Files/Google/Chrome/Application/chrome.exe"
O=/c/Users/Salma/Projects/nextgen-messung/bewegung; mkdir -p $O; : > $O/_log.txt
TESTS="mega-bewegung schwingen gleitflug sprung-gleiten kletterstetigkeit kletterflaeche topout topoutlandung wandlauf kletterproxy landung-hocke"
for t in $TESTS; do
  for v in ref:City-Swing-Referenz int:City-Swing-Integration; do
    k=${v%%:*}; w=${v#*:}
    echo "$(date +%T) start $t $k" >> $O/_log.txt
    ( cd /c/Users/Salma/Projects/$w && timeout 2400 node tools/pruef/$t.js > $O/$t.$k.log 2>&1 ); e=$?
    echo "$(date +%T) ende $t $k exit $e" >> $O/_log.txt
  done
done
