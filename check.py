from pathlib import Path
import json
import subprocess
import sys
from tempfile import TemporaryDirectory

root = Path(__file__).resolve().parent
spec = json.loads((root / "check.json").read_text(encoding="utf-8"))
command = [sys.executable if item == "{python}" else item for item in spec["command"]]
result = subprocess.run([*command, "sample.json"], cwd=root, check=True, capture_output=True, text=True)
report = json.loads(result.stdout)
assert all(report[key] == value for key, value in spec["expected"].items()), report
invalid = subprocess.run([*command, "check.json"], cwd=root, capture_output=True, text=True)
assert invalid.returncode == 2 and invalid.stderr, "Malformed input was accepted"

with TemporaryDirectory() as scratch:
    path = Path(scratch) / "wide.json"
    path.write_text(json.dumps({"sourceEdges": [-1e308, 1e308], "counts": [8], "targetEdges": [-5e307, 0, 5e307]}), encoding="utf-8")
    result = subprocess.run([*command, str(path)], cwd=root, check=True, capture_output=True, text=True)
    assert json.loads(result.stdout) == {
        "sourceCount": 8, "counts": [2, 2], "outsideCount": 4, "belowCount": 2, "aboveCount": 2,
    }, result.stdout
    path.write_text(json.dumps({"sourceEdges": [0, 1, 2], "counts": [1e308, 1e308], "targetEdges": [0, 2]}), encoding="utf-8")
    result = subprocess.run([*command, str(path)], cwd=root, capture_output=True, text=True)
    assert result.returncode == 2 and "numeric range" in result.stderr and not result.stdout, result
print("Sample, extreme-width redistribution, outside mass and invalid input checks passed.")
