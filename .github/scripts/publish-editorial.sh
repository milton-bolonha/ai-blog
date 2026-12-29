#!/usr/bin/env bash
set -euo pipefail

[[ "${GITHUB_REPOSITORY:-}" == "milton-bolonha/ai-blog" && "${GITHUB_REF:-}" == "refs/heads/cmyk" ]]
[[ -n "${PUBLISH_TOKEN:-}" && "$(git rev-parse HEAD)" == "${GITHUB_SHA:-}" ]]
git diff --cached --quiet
git diff --quiet -- content/posts content/settings/ai.json
mapfile -d '' -t files < <(git ls-files --others --exclude-standard -z -- content/posts)
[[ ${#files[@]} == 1 && "${files[0]}" =~ ^content/posts/[a-z0-9-]+\.md$ ]]
file="${files[0]}"
[[ -f "$file" && ! -L "$file" ]]
# Parse the leading YAML block only, without executing any generated content.
awk 'NR == 1 { if ($0 != "---") exit 1; next }
  /^---$/ { ended=1; exit }
  /^draft: true$/ { draft=1 }
  END { if (!ended || !draft) exit 1 }' "$file"

case "${1:-}" in
  automatic)
    jq -e '.newPost == true' content/settings/ai.json >/dev/null
    jq '.newPost = false' content/settings/ai.json > "$RUNNER_TEMP/ai-reset.json"
    mv "$RUNNER_TEMP/ai-reset.json" content/settings/ai.json
    git add -- content/settings/ai.json
    ;;
  prompt) ;;
  *) exit 1 ;;
esac
git add -- "$file"
git -c user.name='Editorial automation' \
    -c user.email='github-actions[bot]@users.noreply.github.com' \
    commit -m 'Create editorial draft for review'

export GIT_TERMINAL_PROMPT=0
git -c credential.helper= \
    -c 'credential.helper=!f() { if test "$1" = get; then printf "username=x-access-token\npassword=%s\n" "$PUBLISH_TOKEN"; fi; }; f' \
    push https://github.com/milton-bolonha/ai-blog.git HEAD:refs/heads/cmyk
