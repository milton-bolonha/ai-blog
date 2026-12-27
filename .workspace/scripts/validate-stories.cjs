// Verificação opcional, fora do build. Só o validador vem da rede.
const fs = require("node:fs/promises");
const path = require("node:path");
const { chromium } = require("@playwright/test");

async function check() {
  const args = process.argv.slice(2);
  const published = args.includes("--build");
  const directory = path.resolve(__dirname, "../../.build", published
    ? "cmyk/landing-page/out/blog/amp" : "cmyk-stories/blog/public/amp");
  const entries = await fs.readdir(directory, { withFileTypes: true }).catch(() => []);
  const files = entries.filter(file => file.isFile() && file.name.endsWith(".stories.amp.html"));
  if (!files.length) throw new Error("Gere os arquivos primeiro com npm run " + (published ? "build" : "stories"));
  const local = args.find(value => value.startsWith("--validator="))?.slice("--validator=".length);
  let source;
  if (local) {
    source = await fs.readFile(local, "utf8");
  } else {
    const response = await fetch("https://cdn.ampproject.org/v0/validator_wasm.js", {
      redirect: "error", signal: AbortSignal.timeout(60000),
    });
    if (!response.ok) throw new Error("Validador AMP indisponível. HTTP " + response.status);
    source = await response.text();
  }

  // Use uma página em branco isolada. Cada HTML entra como texto, sem abrir o site.
  const browser = await chromium.launch({ channel: process.env.PLAYWRIGHT_CHANNEL || "chrome" });
  try {
    const page = await browser.newPage({ offline: true, serviceWorkers: "block" });
    await page.addScriptTag({ content: source });
    await page.evaluate(() => window.amp.validator.init());
    let errors = 0;
    for (const { name } of files) {
      const html = await fs.readFile(path.join(directory, name), "utf8");
      const result = await page.evaluate(input => {
        const validator = window.amp.validator;
        const report = validator.validateString(input);
        return { status: report.status, details: report.errors.map(issue =>
          [issue.severity, issue.line, issue.col, validator.renderErrorMessage(issue)].join(" ")) };
      }, html);
      if (result.status !== "PASS") errors++;
      for (const detail of result.details) console.warn(name, detail);
    }
    console.log(files.length + " Web Stories verificados. Inválidos: " + errors + ".");
    if (errors) process.exitCode = 1;
  } finally {
    await browser.close();
  }
}

check().catch(error => {
  console.error("Validação AMP interrompida.", error.message);
  process.exitCode = 1;
});
