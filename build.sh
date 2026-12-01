#!/bin/bash
# index.src.html → index.html с неразрывными пробелами. Править нужно .src.html
cd "$(dirname "$0")"
TY=~/work/clients/oksana-pavlova/outputs/oksana-pavlova/typograph.py
for d in . shpargalka; do cp "$d/index.src.html" "$d/index.html"; python3 "$TY" "$d/index.html"; done
