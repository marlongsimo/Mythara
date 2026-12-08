#!/bin/zsh
# ./sicht.sh <blend> <out.png> [az-liste] [z] [span]
B=/Applications/Blender.app/Contents/MacOS/Blender; FF=/Users/juliandeusch/Riftmere-Tests/node_modules/ffmpeg-static/ffmpeg
$B -b $1 --python ${0:a:h}/sicht.py -- ${2%.png} ${3:-0,-35,90,180} ${4:-0.9} ${5:-2.0} >/dev/null 2>&1
n=$(wc -l < ${2%.png}.liste); n=$((n+1)); ins=(); for f in $(cat ${2%.png}.liste); do ins+=(-i $f); done
$FF -y -loglevel error $ins -filter_complex hstack=$n $2; rm -f $(cat ${2%.png}.liste) ${2%.png}.liste
