S=/tmp/claude-0/s/744156721948/scratchpad; W=$S/gross/untote; B=$S/bl/bin/python; cd $W
for n in "$@"; do
 $B lauf.py $W/untote_bau.py $W/$n/roh.glb $n 1.8 $W/$n/$n.modell.blend 2>&1 | grep -E "Traceback|Error|passt|line [0-9]"
 GEGNER=$n LOS=0 $B lauf2.py $W/$n/$n.modell.blend $W/untote_rig.py $W/$n/$n.blend 2>&1 | grep -E "Traceback|Error|line [0-9]"
 $B $S/export_npc.py -- $W/$n/$n.blend $W/$n/$n.glb $W/$n/$n.json 2>&1 | grep -E "Traceback"
 cp $W/$n/$n.glb $S/gr/gw/ut_$n.glb
done
