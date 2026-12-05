import subprocess, sys, os
root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
r = subprocess.run(["node", os.path.join(root, "tests", "srs_test.js")], capture_output=True, text=True)
print(r.stdout + r.stderr)
sys.exit(r.returncode)
