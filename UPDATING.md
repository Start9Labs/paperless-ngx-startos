# Updating the upstream version

This package wraps the official [Paperless-ngx](https://github.com/paperless-ngx/paperless-ngx) Docker image, plus a sidecar Redis image used as the task broker.

## Determining the upstream version

- **Paperless-ngx** ([paperless-ngx/paperless-ngx](https://github.com/paperless-ngx/paperless-ngx)) — fetch the latest release tag:

  ```sh
  gh release view -R paperless-ngx/paperless-ngx --json tagName -q .tagName
  ```

  The current pin lives in `startos/manifest/index.ts` at `images.paperless.source.dockerBuild.buildArgs.IMAGE` (the version after the `:` in `ghcr.io/paperless-ngx/paperless-ngx:<version>`), the base the repo's `Dockerfile` builds on.

- **Redis** — pinned to the `redis:8-alpine` major-version tag at `images.redis.source.dockerTag`. It only needs attention when a new Redis major ships or Paperless-ngx changes its supported Redis range (see the [upstream changelog](https://docs.paperless-ngx.com/changelog/)).

## Applying the bump

- Bump the `IMAGE` build arg in `startos/manifest/index.ts` to `ghcr.io/paperless-ngx/paperless-ngx:<new version>` (drop the leading `v` from the release tag).
- Review the [upstream changelog](https://docs.paperless-ngx.com/changelog/) for new or renamed environment variables that affect `startos/main.ts`.
- Check that Paperless-ngx still records document files relative to its media root (`Document.filename` and `archive_filename` in `src/documents/models.py`). Following a shared volume's rename, and moving the document store, rely on it.
- Check that `document_exporter` still takes `--no-progress-bar` and `--delete`, and review its deletion scope and exported credentials against the action warning.
- Check that `startos/timeZones.ts` still matches the image's `zone.tab`, and update it if a zone was added, renamed or removed. A stored zone the list no longer holds falls back to UTC.

  ```sh
  docker run --rm --entrypoint sh ghcr.io/paperless-ngx/paperless-ngx:<new version> \
    -c "grep -v '^#' /usr/share/zoneinfo/zone.tab | cut -f3 | sort"
  ```
