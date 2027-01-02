#!/bin/bash
set -eu
cd "$(dirname "$0")"
export OMP_NUM_THREADS=4 OPENBLAS_NUM_THREADS=1
gcc -O3 -ffast-math -fopenmp -fPIC -shared nacht22.c -lm -o nacht22.so
python -u netz.py nacht22 33800
blender -b -t 3 --python-exit-code 1 --python-expr "import sys;sys.argv=['netz.py','nacht22','33800'];exec(open('netz.py').read())"
python -u backen.py nacht22 ../../assets/salto22.glb Nachtfaden 1536
