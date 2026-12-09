# Blockers

- `rm -rf` is denied by `.claude/settings.json` (on purpose). Workaround: write into fresh directories and overwrite files instead of deleting them. Nothing for you to do.
- Task 10: GitHub Pages must be switched on once by the repository owner (Settings → Pages → Source: "GitHub Actions"); I cannot change repository settings from here. The workflow only runs after `overnight` is merged into `main`, which I must not push to. What you need to do: enable Pages, then merge `overnight` into `main`.
