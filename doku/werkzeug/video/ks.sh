#!/bin/bash
# Kontaktbogen eines Rohclips: ks.sh <clipordner> [spalten]
d=$1; n=$(ls $d/*.jpg | wc -l); c=${2:-6}; step=$(( (n + c - 1) / c ))
ffmpeg -loglevel error -y -framerate 30 -i $d/f%05d.jpg -vf "select='not(mod(n\,$step))',scale=480:-1,drawtext=fontfile=/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf:text='%{n}':fontsize=28:fontcolor=yellow:x=8:y=8,tile=${c}x1" -frames:v 1 ks/$(basename $d).png
