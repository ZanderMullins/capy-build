# Ship it

Use this playbook when a change is ready to leave your machine.

1. **Prove it locally.** Run the narrowest check that covers the change — a typecheck, the one failing test, the build. Paste the real output; never claim a pass you did not see.
2. **Commit in slices.** One logical change per commit. Subject in the imperative mood, body explains why.
3. **Open the pull request.** Title in the repository's style, body that describes shipped behaviour, not the file list.
4. **Watch CI.** A failing check is data: read the log, fix the cause, re-run.
5. **Report.** PR link, what shipped, what is unverified, and the next decision the human owns.

## Rules
- Never force-push a shared branch.
- Never merge without the human's say-so unless the repository grants it in AGENTS.md.
- Keep scratch files out of the commit.
