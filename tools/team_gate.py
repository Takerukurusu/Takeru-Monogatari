"""Local coordination and repository regressions. No deployments, external APIs or spending."""
from pathlib import Path
import subprocess
import sys

root=Path(__file__).resolve().parents[1]
for argv in [['team.py','check'],['test_team.py'],['test_check.py'],['check.py']]:
    print('RUN',*argv,flush=True)
    result=subprocess.run([sys.executable,'-B','tools/'+argv[0],*argv[1:]],cwd=root)
    if result.returncode:
        sys.exit(result.returncode)
print('PASS local coordination and main lab checks only. Review candidate tests separately.')
