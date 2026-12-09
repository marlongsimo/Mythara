import sys, runpy, os
skript = sys.argv[1]; rest = sys.argv[2:]
sys.argv = ["blender", "--python", skript, "--"] + rest
os.chdir(os.path.dirname(skript)); runpy.run_path(skript, run_name="__main__")
