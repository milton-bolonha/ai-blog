const fs = require("node:fs");
const path = require("node:path");
const version = require("../../../../content/settings/version.json");
const workflows = path.resolve(__dirname, "../../../../.github/workflows");

const checkout = "actions/checkout@11bd71901bbe5b1630ceea73d27597364c9af683";
const setupNode = "actions/setup-node@49933ea5288caeca8642d1e84afbd3f7d6820020";

function commonUpdate(versionSettings) {
  const sourceRepo = versionSettings.customNextSource || "milton-bolonha/core";
  if (!/^[a-zA-Z0-9_-]+\/[a-zA-Z0-9_.-]+$/.test(sourceRepo) || sourceRepo.endsWith("/..")) {
    throw new Error("Invalid core source repository");
  }
  return `name: Update core source
on:
  workflow_call:
    inputs:
      manual:
        type: boolean
        required: true
    secrets:
      PAT:
        required: true
      CORE_SOURCE_READ_TOKEN:
        required: false
permissions:
  contents: read
jobs:
  update:
    if: github.ref_name == github.event.repository.default_branch
    runs-on: ubuntu-latest
    steps:
      - uses: ${checkout}
        with:
          persist-credentials: false
      - id: gate
        env:
          MANUAL: \${{ inputs.manual }}
        run: |
          if [[ "$MANUAL" == "true" ]]; then
            enabled=$(jq -r '.update == true' content/settings/version.json)
          elif [[ $(date -u +%-d) -le 7 ]]; then
            enabled=$(jq -r '.automaticUpdates == true' content/settings/version.json)
          else
            enabled=false
          fi
          if [[ "$enabled" == true ]]; then echo 'enabled=true' >> "$GITHUB_OUTPUT"; fi
      - uses: ${checkout}
        if: steps.gate.outputs.enabled == 'true'
        with:
          repository: '${sourceRepo}'
          path: .core-update-source
          persist-credentials: false
          token: \${{ secrets.CORE_SOURCE_READ_TOKEN || github.token }}
      - uses: ${setupNode}
        if: steps.gate.outputs.enabled == 'true'
        with:
          node-version-file: .nvmrc
      - name: Build with the updated source
        if: steps.gate.outputs.enabled == 'true'
        run: |
          rsync -a --delete --exclude='.git' .core-update-source/ core/src/
          jq '.update = false' content/settings/version.json > "$RUNNER_TEMP/version.json"
          cp "$RUNNER_TEMP/version.json" content/settings/version.json
          npm ci
          npm run build
      - name: Publish verified core update
        if: steps.gate.outputs.enabled == 'true'
        env:
          PUBLISH_TOKEN: \${{ secrets.PAT }}
        run: bash .github/scripts/publish-editorial.sh core/src content/settings/version.json content/public .github/workflows
`;
}

function caller(trigger, manual) {
  return `name: Apply core updates
on:
${trigger}
permissions:
  contents: read
jobs:
  apply-update:
    uses: ./.github/workflows/common-update-core-src.yml
    with:
      manual: ${manual}
    secrets:
      PAT: \${{ secrets.PAT }}
      CORE_SOURCE_READ_TOKEN: \${{ secrets.CORE_SOURCE_READ_TOKEN }}
`;
}

function writeCommomUpdate(dir = workflows, settings = version) {
  fs.writeFileSync(path.join(dir, "common-update-core-src.yml"), commonUpdate(settings));
}

function writeMonthlyUpdateYML(dir = workflows, settings = version) {
  const target = path.join(dir, "update-core-src-first-monday.yml");
  if (!settings.automaticUpdates) {
    fs.rmSync(target, { force: true });
    return;
  }
  writeCommomUpdate(dir, settings);
  fs.writeFileSync(target, caller("  schedule:\n    - cron: '0 8 * * 1'", false));
}

function writeUserUpdateYML(dir = workflows, settings = version) {
  writeCommomUpdate(dir, settings);
  fs.writeFileSync(path.join(dir, "update-core-src-user-trigger.yml"), caller(
    '  push:\n    paths:\n      - "content/settings/version.json"', true
  ));
}

module.exports = { writeCommomUpdate, writeMonthlyUpdateYML, writeUserUpdateYML };
