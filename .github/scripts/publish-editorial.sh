#!/usr/bin/env bash
set -euo pipefail

# Only the publishing step receives the fine-grained token for this mirror.
# Keep credentials out of Git configuration, remote URLs and command arguments.
git add -A -- "$@"
if git diff --cached --quiet; then
  echo "No editorial changes to publish."
  exit 0
fi
git -c user.name='Editorial automation' \
    -c user.email='github-actions[bot]@users.noreply.github.com' \
    commit -m 'Update generated editorial content'

export GIT_TERMINAL_PROMPT=0
git -c credential.helper= \
    -c 'credential.helper=!f() { if test "$1" = get; then printf "username=x-access-token\npassword=%s\n" "$PUBLISH_TOKEN"; fi; }; f' \
    push https://github.com/milton-bolonha/ai-blog.git HEAD:master
