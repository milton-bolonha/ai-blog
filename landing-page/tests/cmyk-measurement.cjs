// Teste isolado do componente real numa página exportada. Nenhuma tag externa é baixada.
const path = require("node:path");
const { once } = require("node:events");
const { chromium, expect } = require("@playwright/test");
const { build } = require("esbuild");
const { createExportServer } = require("../../.workspace/scripts/serve-export.cjs");

async function instrumentation() {
  const { outputFiles } = await build({
    bundle: true, write: false, jsx: "automatic", platform: "browser",
    plugins: [{
      name: "router",
      setup(builder) {
        builder.onResolve({ filter: /^next\/router$/ }, () => ({ path: "router", namespace: "simulated" }));
        builder.onLoad({ filter: /.*/, namespace: "simulated" }, () => ({
          contents: "export const useRouter = () => ({ asPath: location.pathname, isReady: true })",
        }));
      },
    }],
    define: { "process.env.PUBLIC_MEASUREMENT_ID": '"G-TEST123456"', "process.env.NODE_ENV": '"production"',
      "process.env": "{}" },
    stdin: {
      loader: "jsx", resolveDir: path.resolve(__dirname, "../../content/measurement"),
      contents: `
        import { createRoot } from "react-dom/client";
        import Measurement, { MeasurementPreferences } from "./Measurement.jsx";
        const root = document.body.appendChild(document.createElement("div"));
        createRoot(root).render(<>
          <Measurement /><MeasurementPreferences />
        </>);
      `,
    },
  });
  return outputFiles[0].text;
}

async function exercise(browser, origin, code, width, pathname) {
  const mobile = width === 390;
  const context = await browser.newContext({ viewport: { width, height: mobile ? 844 : 900 },
    isMobile: mobile, hasTouch: mobile, locale: "pt-BR", serviceWorkers: "block" });
  const tags = [];
  try {
    await context.route("**/*", route => {
      const url = new URL(route.request().url());
      if (url.origin === origin && route.request().method() === "GET") return route.continue();
      if (url.origin === "https://www.googletagmanager.com" &&
          ["/gtag/js", "/gtm.js"].includes(url.pathname) && /^G(TM)?-[A-Z0-9]+$/.test(url.searchParams.get("id"))) {
        tags.push(url.pathname);
        return route.fulfill({ contentType: "application/javascript", body: "document.cookie='tag_simulada=1; Path=/; SameSite=Lax'" });
      }
      return route.abort();
    });
    const page = await context.newPage();
    const errors = [];
    page.on("pageerror", err => errors.push(err.message));
    await page.goto(origin + pathname + "?q=privado", { waitUntil: "load" });
    const button = name => page.getByRole("button", { name, exact: true });
    if (!(await button("Preferências de medição").count())) await page.addScriptTag({ content: await code() });
    await expect(button("Recusar")).toBeInViewport();
    await expect(button("Aceitar")).toBeInViewport();
    expect(tags).toEqual([]);
    await button("Recusar").click();
    await expect(button("Recusar")).toHaveCount(0);
    expect(await context.cookies()).toEqual([]);
    expect(tags).toEqual([]);
    await button("Preferências de medição").click();
    await button("Aceitar").click();
    await expect.poll(() => context.cookies().then(list => list.map(c => c.name))).toEqual(["tag_simulada"]);
    expect(tags).toHaveLength(1);
    const events = await page.evaluate(() => (window.dataLayer || [])
      .filter(entry => entry[0] === "event" || entry.event)
      .map(entry => entry.event ? entry : { event: entry[1], ...entry[2] }));
    expect(events.filter(entry => entry.event === "page_view")).toHaveLength(1);
    expect(JSON.stringify(events)).not.toContain("privado");
    await button("Preferências de medição").click();
    await Promise.all([page.waitForEvent("load"), button("Recusar").click()]);
    expect(await page.evaluate(() => localStorage.getItem("escola:medicao:v1"))).toBe("deny");
    expect(tags).toHaveLength(1);
    expect(errors).toEqual([]);
    console.log(width, pathname, "consentimento e revogação OK");
  } finally {
    await context.close();
  }
}

(async () => {
  let simulated;
  const code = () => simulated ??= instrumentation();
  const browser = await chromium.launch({ headless: true, channel: process.env.PLAYWRIGHT_CHANNEL || "chrome" });
  try {
    for (const [workspace, base, pathname] of [["blog", "/blog", "/blog/"], ["landing-page", "", "/contato/"]]) {
      const server = createExportServer(path.resolve(__dirname, "../../.build/cmyk", workspace, "out"), base);
      server.listen(0, "127.0.0.1");
      await once(server, "listening");
      try {
        for (const width of [390, 1440]) await exercise(browser, "http://127.0.0.1:" + server.address().port, code, width, pathname);
      } finally {
        server.close();
        server.closeAllConnections();
      }
    }
  } finally {
    await browser.close();
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
