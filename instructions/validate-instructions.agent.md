# Validate and resolve the complete unittest suite

## Scope

Review and process all Python application files and all unittest test files discovered by the Python unittest runner.

## Input files

- Application Python files, including `*.py` modules used by the dashboard, calculator, database, and HTTP server.
- Test files matching `test*.py`.
- [backlog.md](../backlog.md) for the backlog requirement and completed-task context.

## Validation

1. Run `python3 scripts/validate_unittest.py` from the repository root.
   This script processes every discovered `test*.py` file individually and then runs
   the complete `python -m unittest` suite.
2. Report the test discovery and per-file results.
3. For every failure or error:
   - Identify the failing test and traceback.
   - Determine whether the failure is caused by application code, test code, or environment/setup.
   - Make the smallest code or test change that resolves the root cause.
   - Preserve existing calculator behavior and unrelated dashboard behavior.
4. Re-run `python -m unittest` after fixes.
5. Repeat fix-and-re-run cycles until the suite passes or a blocker is explicitly identified.

## Constraints

- Do not alter task requirements or claim success when failures remain.
- Do not replace or weaken assertions merely to hide failures.
- Do not modify database or application data outside source control.
- Treat infrastructure, dependency, and environment failures separately from code failures.

## Output format

Return a Markdown summary with this structure:

```markdown
## unittest validation

- Status: PASS | FAIL | BLOCKED
- Tests run: <count>
- Failures: <count>
- Errors: <count>
- Skipped: <count>

### Resolved failures
- <test name>: <root cause and fix>

### Remaining failures
- <test name>: <failure reason or blocker>

### Files changed
- <path>: <summary>
```
