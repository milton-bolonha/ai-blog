const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { transpileModule, ModuleKind, ScriptTarget } = require("typescript");
const { integrate } = require("../../.workspace/scripts/integrar-inteligencia.cjs");

// Os recortes abaixo só contêm âncoras públicas do formato do painel.
const view = "crm/src/ui.tsx";
const app = "crm/src/App.tsx";
const handler = "crm/server/handler.ts";
const api = "crm/netlify/functions/api.ts";
const main = "crm/src/main.tsx";
const config = "netlify.toml";

function fixture(t) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "inteligencia-test-"));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  function write(name, body) {
    const file = path.join(root, name);
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, body.replaceAll("\n", "\r\n"));
  }
  const read = name => fs.readFileSync(path.join(root, name), "utf8");
  write("crm/inteligencia/Centro.tsx", "export default function Centro() { return null }");
  write("crm/inteligencia/privado.ts", "export function inteligencia(request: Request, role: string) { return Response.json({role}) }");
  write(view, "export type View = 'Meu dia' | 'Entradas' | 'Oportunidades' | 'Minha conta'");
  write(main, `import { useCallback, useEffect, useState, lazy, Suspense } from 'react'
function SessionGate() {
    async function enter() {
      const profile = await client('', exit).get<Me>('me')
      history.replaceState(null, '', '/dashboard')
      setMe(profile)
    }
}`);
  write(config, `[[headers]]
  for = "/dashboard/*"
  [headers.values]
    Cache-Control = "private, no-store"
    X-Robots-Tag = "noindex, nofollow"`);
  write(app, `// Trecho editado na empresa
import {
  PanelsTopLeft,
} from 'lucide-react'
const nav = [
  ['Oportunidades', PanelsTopLeft],
]
function App() {
  const [view, setView] = useState<View>('Meu dia')
  const go: Navigate = (target, filter = 'all', query = '', stage) => {
    setView(target)
  }
  useEffect(() => {
    let live = true
    setLoading(true)
  }, [api, scope, revision])
  return <main>
    {nav.map(([label, Icon]) => (
      <button disabled={loading}><span>{label}</span></button>
    ))}
    {me.role === 'manager' && view !== 'Minha conta' && <select />}
    {error && <p role="alert">{error}</p>}
    {!data && loading && <Blank>Carregando…</Blank>}
    {data?.sync && view !== 'Minha conta' && <IntakeStatus />}
          {data && view === 'Meu dia' && <Dashboard data={data} go={go} open={setSelected} />}
  </main>
}`);
  write(handler, `import { operations } from './operations.js'
const problem = (status, error) => Response.json({ error }, { status })
export async function privateRoutes(request: Request, db: Database, user: Session) {
  const { pathname } = new URL(request.url)
  return operations(request, db, user)
}`);
  write(api, `import { privateRoutes } from '../../server/handler.js'
const checkRequest = async req => req.headers.has('X-Blocked') ? new Response(null, {status:403}) : null
export async function entry(req, database, env, trace, auth, protect) {
    const invalid = await checkRequest(req, env.CRM_ORIGIN!)
    if (invalid) return protect(trace.finish(invalid))
    const user = await auth(req, database, env, trace.mark)
    if (user instanceof Response) return protect(trace.finish(user))
    trace.mark('route')
    return protect(trace.finish(await privateRoutes(req, database, user)))
}`);
  return { root, read, write };
}

test("Centro · checagem sem gravação, integração repetível e preservação de edições", t => {
  const { root, read } = fixture(t);
  const files = [api, handler, app, view, main, config].sort();
  const before = files.map(read);
  assert.deepEqual(integrate(root, { check: true }).sort(), files);
  assert.deepEqual(files.map(read), before);
  assert.deepEqual(integrate(root).sort(), files);
  const after = files.map(read);
  assert.deepEqual(integrate(root), []);
  assert.deepEqual(files.map(read), after);
  assert.ok(after.every(body => !/(?:^|[^\r])\n/.test(body)));
  assert.match(read(app), /^\/\/ Trecho editado na empresa/);
  assert.equal(read(app).split("<Centro key={revision} client={api} adsRoute={adsRoute} />").length, 2);
  assert.match(read(app), /if \(inCenter\) return/);
  assert.doesNotMatch(read(app), /privado\.js|marketResearch/);
  assert.ok(read(view).includes("'Centro de Inteligência'"));
  assert.ok(read(app).includes("setAdsRoute(false)"));
  assert.ok(read(main).includes("ads ? '/dashboard/ads' : '/dashboard'"));
  assert.ok(read(config).includes('from = "/dashboard/ads"\r\n  to = "/dashboard/index.html"\r\n  status = 200'));
  assert.ok(read(config).includes('X-Robots-Tag = "noindex, nofollow"'));
});

test("Centro · regra de Ads conflitante impede gravações na edição de destino", t => {
  const { root, read, write } = fixture(t);
  const before = read(app);
  write(config, '[[redirects]]\n  from = "/dashboard/*"\n  to = "/outra-tela/"\n' + read(config).replaceAll("\r\n", "\n"));
  assert.throws(() => integrate(root), /regra existente/);
  assert.equal(read(app), before);
});

test("Centro · nenhuma alteração em versão incompatível, parcial ou ambígua", t => {
  const { root, read, write } = fixture(t);
  const files = [handler, api, view];
  const before = files.map(read);
  write(app, read(app).replaceAll("\r\n", "\n") + "\n  PanelsTopLeft,");
  assert.throws(() => integrate(root), /ambíguo/);
  assert.deepEqual(files.map(read), before);
  fs.unlinkSync(path.join(root, app));
  assert.throws(() => integrate(root), /painel com fontes/);
  assert.deepEqual(files.map(read), before);
});

test("Centro · rota privada exige a sessão validada e permanece indisponível na demonstração", async t => {
  const { root, read, write } = fixture(t);
  integrate(root);
  for (const file of [handler, api, "crm/inteligencia/privado.ts"]) {
    const result = transpileModule(read(file), { compilerOptions: { module: ModuleKind.CommonJS, target: ScriptTarget.ES2023 } });
    write(file.replace(/\.ts$/, ".js"), result.outputText.replaceAll("\r\n", "\n"));
  }
  write("crm/server/operations.js", "exports.operations = () => new Response(null, {status:404})");
  const { privateRoutes } = require(path.join(root, "crm/server/handler.js"));
  const { entry } = require(path.join(root, "crm/netlify/functions/api.js"));
  const req = new Request("https://example.org/api/inteligencia");
  const user = { role: "agent" };
  const passthrough = value => value;
  const call = (auth, request = req) => entry(request, {}, {}, { finish: passthrough, mark() {} }, auth, passthrough);
  assert.equal((await privateRoutes(req, {}, user)).status, 403);
  const blocked = new Request(req, { headers: { "X-Blocked": "1" } });
  assert.equal((await call(() => assert.fail('Autenticação inesperada'), blocked)).status, 403);
  assert.equal((await call(() => new Response(null, { status: 401 }))).status, 401);
  assert.deepEqual(await (await call(() => user)).json(), user);
  assert.equal((await privateRoutes(new Request(req, {method: "POST"}), {}, user, "identity")).status, 404);
});

