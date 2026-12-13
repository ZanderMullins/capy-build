# Sentry triage

1. Pull the top issue for the release you care about.
2. Group the stack frames by file and find the first frame you actually own.
3. Reproduce locally before changing anything.
4. Fix, then prove the error no longer fires.
