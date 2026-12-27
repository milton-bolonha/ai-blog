const tasks = {
  scheduled: {
    name: "Publish scheduled posts",
    command: "npm run build",
    paths: "content/public .github/workflows",
  },
  gptSchedule: {
    name: "Generate a scheduled editorial draft",
    command: "npm run autogpt",
    paths: "content .github/workflows",
  },
};

function cron(schedule, type) {
  // These fields are constructed from editorial settings and go into YAML.
  if (!/^[\d*/,-]+(?: [\d*/,-]+){4}$/.test(schedule)) {
    throw new Error("Invalid editorial schedule");
  }
  const usesAI = type === "gptSchedule";
  const task = usesAI ? tasks.gptSchedule : tasks.scheduled;
  const credentials = usesAI ? `
        env:
          CHATGPT_API_KEY: \${{ secrets.CHATGPT_API_KEY }}
          CLOUDINARY_API_SECRET: \${{ secrets.CLOUDINARY_API_SECRET }}` : "";

  return `name: ${task.name}

on:
  schedule:
    - cron: '${schedule}'
  workflow_dispatch:

permissions:
  contents: read

jobs:
  generate:
    if: github.ref_name == github.event.repository.default_branch
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@11bd71901bbe5b1630ceea73d27597364c9af683 # v4.2.2
        with:
          persist-credentials: false
      - uses: actions/setup-node@49933ea5288caeca8642d1e84afbd3f7d6820020
        with:
          node-version-file: ".nvmrc"
      - run: npm ci
      - name: Run editorial task${credentials}
        run: ${task.command}
      - name: Publish editorial changes
        if: github.ref_name == github.event.repository.default_branch
        env:
          PUBLISH_TOKEN: \${{ secrets.PAT }}
        run: bash .github/scripts/publish-editorial.sh ${task.paths}
`;
}

module.exports = cron;
