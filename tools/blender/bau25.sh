#!/bin/bash
set -eu
cd "$(dirname "$0")"
export OMP_NUM_THREADS=2 OPENBLAS_NUM_THREADS=1
id=$1
namen=(held-kobalt held-orkan held-sehne held-basalt held-basaltberg held-bollwerk gegner-schlaeger gegner-waechter gegner-werfer gegner-flink gegner-brecher gegner-duellant gegner-stuermer boss-abriss boss-enforcer boss-reflex boss-schatten)
n=${namen[$id]}
f=ensemble$id
tri=29800;res=1280
if ((id>=6&&id<13)); then tri=14600;res=768;fi
if ((id>=13)); then tri=22800;res=1024;fi
gcc -O3 -ffast-math -fopenmp -fPIC -shared -DID=$id ensemble25.c -lm -o $f.so
if [[ ${NUR_FARBE:-0} != 1 ]]; then
python -u netz25.py $f $tri
blender -b -t 2 --python-exit-code 1 --python-expr "import sys;sys.argv=['netz25.py','$f','$tri'];exec(open('netz25.py').read())"
fi
python -u backen.py $f ../../assets/$n.glb "$n 2.5" $res "$(python -c "import json;print(json.dumps(json.load(open('licht25.json'))[$id]))")"
