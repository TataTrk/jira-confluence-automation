# Module 15 Completion Report

## Script Metadata
- Filename: `scripts/validate_unittest.py`
- Language: Python
- Purpose: Processes Python `test*.py` files individually, runs each unittest file once, then runs the complete unittest suite.

## Script Contents

```python
#!/usr/bin/env python3

import argparse
import subprocess
import sys
from pathlib import Path


def discover_test_files(root: Path) -> list[Path]:
    return sorted(
        path
        for path in root.rglob("test*.py")
        if ".git" not in path.parts
        and "venv" not in path.parts
        and ".venv" not in path.parts
    )


def run_unittest(root: Path, target: str | None = None) -> subprocess.CompletedProcess[str]:
    command = [sys.executable, "-m", "unittest"]
    if target:
        command.append(target)
    return subprocess.run(
        command,
        cwd=root,
        text=True,
        capture_output=True,
        check=False,
    )


def relative_target(root: Path, test_file: Path) -> str:
    return test_file.relative_to(root).as_posix()


def print_result(label: str, result: subprocess.CompletedProcess[str]) -> None:
    status = "PASS" if result.returncode == 0 else "FAIL"
    print(f"\n## {label}")
    print(f"- Status: {status}")
    print(f"- Exit code: {result.returncode}")
    if result.stdout.strip():
        print("\n### stdout")
        print("```text")
        print(result.stdout.rstrip())
        print("```")
    if result.stderr.strip():
        print("\n### stderr")
        print("```text")
        print(result.stderr.rstrip())
        print("```")


def main() -> int:
    parser = argparse.ArgumentParser(
        description="Run each unittest file individually, then run the complete suite."
    )
    parser.add_argument(
        "--root",
        type=Path,
        default=Path(__file__).resolve().parents[1],
        help="Repository root (defaults to the parent of scripts/).",
    )
    args = parser.parse_args()
    root = args.root.resolve()

    test_files = discover_test_files(root)
    print("# unittest validation")
    print(f"\n- Test files discovered: {len(test_files)}")

    had_file_failure = False
    for test_file in test_files:
        target = relative_target(root, test_file)
        result = run_unittest(root, target)
        print_result(target, result)
        had_file_failure = had_file_failure or result.returncode != 0

    full_suite = run_unittest(root)
    print_result("python -m unittest (complete suite)", full_suite)

    if not test_files:
        print("\n## Result")
        print("- Status: BLOCKED")
        print("- Reason: no test*.py files discovered.")
        return 2

    if had_file_failure or full_suite.returncode != 0:
        print("\n## Result")
        print("- Status: FAIL")
        return 1

    print("\n## Result")
    print("- Status: PASS")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
```

## Parameters
| Parameter | Description | Default |
|-----------|-------------|---------|
| `--root` | Root directory in which to discover `test*.py` files and run unittest. | Repository root, derived from `scripts/validate_unittest.py` |

## Test Run Output

~~~text
# unittest validation

- Test files discovered: 2

## test_math.py
- Status: PASS
- Exit code: 0

### stderr
.
----------------------------------------------------------------------
Ran 1 test in 0.000s

OK

## test_text.py
- Status: PASS
- Exit code: 0

### stderr
.
----------------------------------------------------------------------
Ran 1 test in 0.000s

OK

## python -m unittest (complete suite)
- Status: PASS
- Exit code: 0

### stderr
..
----------------------------------------------------------------------
Ran 2 tests in 0.000s

OK

## Result
- Status: PASS
~~~
