// Aplica só as ligações no painel existente. Não importa contas, dados ou fontes de outra edição.
const fs = require("node:fs");
const path = require("node:path");
const { randomUUID } = require("node:crypto");

const label = "Centro de Inteligência";
const gate = [
  "    const invalid = await checkRequest(req, env.CRM_ORIGIN!)",
  "    if (invalid) return protect(trace.finish(invalid))",
  "    const user = await auth(req, database, env, trace.mark)",
  "    if (user instanceof Response) return protect(trace.finish(user))",
  "    trace.mark('route')",
  "    return protect(trace.finish(await privateRoutes(req, database, user)))",
].join("\n");
const nav = "  ['Oportunidades', PanelsTopLeft],";
const view = "export type View = 'Meu dia' | 'Entradas' | 'Oportunidades' | 'Minha conta'";
const route = "export async function privateRoutes(request: Request, db: Database, user: Session) {\n" +
  "  const { pathname } = new URL(request.url)";
const home = "          {data && view === 'Meu dia' && <Dashboard data={data} go={go} open={setSelected} />}";
const state = "  const [view, setView] = useState<View>('Meu dia')";
const authenticated = "  const authenticated = !('demo' in me && me.demo)";
const inCenter = "  const inCenter = authenticated && view === '" + label + "'";
const prevCenter = home + "\n          {inCenter && (\n" +
  "            <Suspense fallback={<Blank>Carregando inteligência…</Blank>}>\n" +
  "              <Centro key={revision} client={api} />\n" +
  "            </Suspense>\n          )}";
const navigate = "  const go: Navigate = (target, filter = 'all', query = '', stage) => {";
const dashboard = '[[headers]]\n  for = "/dashboard/*"\n  [headers.values]\n    Cache-Control = "private, no-store"';
const rewrite = '[[redirects]]\n  from = "/dashboard/ads"\n  to = "/dashboard/index.html"\n  status = 200\n  force = true';

// A demonstração também chama privateRoutes. Só a Function, depois de validar a sessão,
// passa a origem autenticada. Nenhum parâmetro de URL ou do navegador decide isso.
const replacements = {
  "crm/server/handler.ts": [
    ["import { operations } from './operations.js'",
      "import { operations } from './operations.js'\nimport { inteligencia } from '../inteligencia/privado.js'"],
    [route, route.replace("user: Session)", "user: Session, source?: 'identity')") + "\n" +
      "  if (pathname === '/api/inteligencia' && request.method === 'GET') {\n" +
      "    if (source !== 'identity') return problem(403, 'Acesso restrito à equipe.')\n" +
      "    return inteligencia(request, user.role)\n  }"],
  ],
  "crm/netlify/functions/api.ts": [[gate, gate.replace("privateRoutes(req, database, user)", "privateRoutes(req, database, user, 'identity')")]],
  "crm/src/ui.tsx": [[view, view + " | '" + label + "'"]],
  "crm/src/main.tsx": [
    ["useCallback, useEffect, useState, lazy, Suspense", "useCallback, useEffect, useRef, useState, lazy, Suspense"],
    ["function SessionGate() {", "function SessionGate() {\n" +
      "  const pendingAds = useRef(['/dashboard/ads', '/dashboard/ads/'].includes(location.pathname))"],
    ["      history.replaceState(null, '', '/dashboard')\n      setMe(profile)",
      "      const ads = pendingAds.current && !('demo' in profile && profile.demo)\n" +
      "      pendingAds.current = false\n" +
      "      history.replaceState(null, '', ads ? '/dashboard/ads' : '/dashboard')\n      setMe(profile)"],
  ],
  "netlify.toml": [[dashboard, rewrite + "\n\n" + dashboard]],
  "crm/src/App.tsx": [
    ["  PanelsTopLeft,", "  PanelsTopLeft,\n  Radar,"],
    ["const nav = [", "const Centro = lazy(() => import('../inteligencia/Centro.js'))\nconst nav = ["],
    [nav, nav + "\n  ['" + label + "', Radar],"],
    [state, [authenticated,
      "  const [adsRoute, setAdsRoute] = useState(() => authenticated && location.pathname === '/dashboard/ads')",
      "  const [view, setView] = useState<View>(adsRoute ? '" + label + "' : 'Meu dia')", inCenter].join("\n"),
      [state, authenticated, inCenter].join("\n")],
    [navigate, navigate + "\n    if (adsRoute) {\n      setAdsRoute(false)\n" +
      "      history.replaceState(null, '', '/dashboard')\n    }"],
    ["  useEffect(() => {\n    let live = true\n    setLoading(true)",
      "  useEffect(() => {\n    if (inCenter) return\n    let live = true\n    setLoading(true)"],
    ["  }, [api, scope, revision])", "  }, [api, scope, revision, inCenter])"],
    ["{nav.map(([label, Icon]) => (", "{nav.filter(([, Icon]) => authenticated || Icon !== Radar).map(([label, Icon]) => ("],
    ["<span>{label}</span>", "<span>{Icon === Radar ? 'Inteligência' : label}</span>"],
    ["{me.role === 'manager' && view !== 'Minha conta' &&", "{!inCenter && me.role === 'manager' && view !== 'Minha conta' &&"],
    ["disabled={loading}", "disabled={!inCenter && loading}"],
    ["{error && <p role=\"alert\">", "{!inCenter && error && <p role=\"alert\">"],
    ["{!data && loading && <Blank>", "{!inCenter && !data && loading && <Blank>"],
    ["{data?.sync && view !== 'Minha conta' &&", "{!inCenter && data?.sync && view !== 'Minha conta' &&"],
    [home, prevCenter.replace("client={api} />", "client={api} adsRoute={adsRoute} />"), prevCenter],
  ],
};

function transform(file, source) {
  if (typeof source !== "string") throw Error("Falta o arquivo " + file);
  const newline = source.includes("\r\n") ? "\r\n" : "\n";
  if (file === "netlify.toml") {
    const existing = source.replace(rewrite.replaceAll("\n", newline), "");
    if (/^\s*from\s*=\s*['"]\/(?:dashboard(?:\/ads\/?|\/\*)?|\*)['"]/m.test(existing)) {
      throw Error("Confirme a regra existente para /dashboard/ads no netlify.toml.");
    }
  }
  for (const pair of replacements[file]) {
    const [before, after, previous] = pair.map(fragment => fragment.replaceAll("\n", newline));
    const fragment = [after, previous, before].find(value => value && source.includes(value));
    const rest = fragment && source.replace(fragment, "");
    if (!fragment || pair.some(item => rest.includes(item.replaceAll("\n", newline)))) {
      throw Error("Trecho ausente ou ambíguo em " + file + ". Confira a versão do painel antes de integrar.");
    }
    if (fragment !== after) source = source.replace(fragment, after);
  }
  return source;
}

function prepare(sources) {
  return Object.fromEntries(Object.keys(replacements).map(file => [file, transform(file, sources[file])]));
}

function checkedFile(root, file) {
  const parts = file.split("/");
  const target = path.join(root, file);
  let current = root;
  for (const part of parts) {
    current = path.join(current, part);
    const stats = fs.lstatSync(current, { throwIfNoEntry: false });
    if (!(current === target ? stats?.isFile() : stats?.isDirectory())) {
      throw Error("Confira " + file + ". É necessário um painel com fontes locais completas, sem atalhos.");
    }
  }
  return current;
}

function replace(root, file, before, after) {
  const target = checkedFile(root, file);
  const temp = target + "." + randomUUID() + ".tmp";
  fs.writeFileSync(temp, after, { flag: "wx", mode: fs.statSync(target).mode });
  try {
    if (fs.readFileSync(target, "utf8") !== before) throw Error("Edição simultânea em " + file);
    fs.renameSync(temp, target);
  } catch (error) {
    fs.unlinkSync(temp);
    throw error;
  }
}

function integrate(root, { check = false } = {}) {
  for (const file of ["crm/inteligencia/Centro.tsx", "crm/inteligencia/privado.ts"]) checkedFile(root, file);
  const before = {};
  for (const file of Object.keys(replacements)) before[file] = fs.readFileSync(checkedFile(root, file), "utf8");
  // A versão com rotas compartilhadas já contém a navegação completa.
  // Não tente aplicar as substituições do painel antigo a essa versão.
  if (before["crm/src/main.tsx"].includes("import { dashboardRoute }")) {
    const routes = fs.readFileSync(checkedFile(root, "crm/src/routes.ts"), "utf8");
    checkedFile(root, "crm/inteligencia/Redes.tsx");
    const complete = ["inteligencia", "ads", "redes"].every(slug =>
      routes.includes("'/dashboard/" + slug + "'") && before["netlify.toml"].includes('from = "/dashboard/' + slug + '"'));
    if (!complete || !before["crm/src/App.tsx"].includes("<Centro ") ||
        !before["crm/src/App.tsx"].includes("<Redes ") ||
        !before["crm/server/handler.ts"].includes("source !== 'identity'") ||
        !before["crm/netlify/functions/api.ts"].includes("privateRoutes(req, database, user, 'identity')")) {
      throw Error("Integração parcial do CRM. Confira as rotas, a autenticação e o menu antes de continuar.");
    }
    return [];
  }
  const after = prepare(before);
  const pending = Object.keys(after).filter(file => before[file] !== after[file]);
  if (check) return pending;
  const completed = [];
  try {
    for (const file of pending) {
      replace(root, file, before[file], after[file]);
      completed.push(file);
    }
  } catch (error) {
    for (const file of completed.reverse()) replace(root, file, after[file], before[file]);
    throw error;
  }
  return pending;
}

if (require.main === module) {
  try {
    const args = process.argv.slice(2);
    if (args.length > 1 || (args.length && args[0] !== "--check"))
      throw Error("Use node .workspace/scripts/integrar-inteligencia.cjs [--check] na edição com CRM.");
    const check = args.includes("--check");
    const files = integrate(path.resolve(__dirname, "../.."), { check });
    if (!files.length) console.log("Centro de Inteligência já integrado.");
    else console.log(check ? "Painel compatível. Alterações previstas" : "Centro de Inteligência integrado", files.join(", "));
  } catch (err) {
    console.error(err.code ? "Falha ao conferir os arquivos locais do CRM." : err.message);
    process.exitCode = 1;
  }
}

module.exports = { prepare, integrate };
