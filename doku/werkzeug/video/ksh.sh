#!/bin/bash
# Kontaktbogen mit Zeit in s: ksh.sh <ordner> <fps> <schritt_bilder> [breite]
d=$1; f=${2:-30}; s=${3:-6}; w=${4:-240}
n=$(ls $d/*.jpg | wc -l); c=$(( (n + s - 1) / s ))
ffmpeg -loglevel error -y -framerate $f -i $d/f%05d.jpg -vf "select='not(mod(n\,$s))',scale=$w:-1,drawtext=fontfile=/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf:text='%{eif\:n*$s/$f*100\:d}':fontsize=22:fontcolor=yellow:borderw=2:x=6:y=6,tile=${c}x1" -frames:v 1 ks/$(basename $d).png
