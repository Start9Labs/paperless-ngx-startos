# AGENTS.md

This is a StartOS service-package repository — it builds a `.s9pk` for StartOS.

Develop it inside a StartOS packaging workspace created by `start-cli s9pk init-workspace`,
which provides the packaging guide and agent context one level up. If you're reading this in a
bare clone with no workspace, the full guide is at <https://docs.start9.com/packaging>.

## This repo

- **Don't make `PAPERLESS_CORS_ALLOWED_HOSTS`/`PAPERLESS_CSRF_TRUSTED_ORIGINS` static** — a list that misses the browser's origin rejects logins as CSRF failures, which looks like a wrong password.
- **Mount shared volumes only at `/mnt/volumes/<volume name>`, and store only the volume id** — other packages mount the same path, and names change.
