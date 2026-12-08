import sys, runpy, os, bpy
blend = sys.argv[1]; skript = sys.argv[2]; rest = sys.argv[3:]
bpy.ops.wm.open_mainfile(filepath=blend)
sys.argv = ["blender", "--python", skript, "--"] + rest
os.chdir(os.path.dirname(skript)); runpy.run_path(skript, run_name="__main__")
