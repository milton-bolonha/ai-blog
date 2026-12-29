import business from "../../content/settings/business.json" with { type: "json" };
import settings from "../../content/settings/adsPost.json" with { type: "json" };

const origin = new URL(business.siteUrl).origin;
const repo = "milton-bolonha/ai-blog";
const workflow = "/workflows/ads-post.yml";
const branch = "master";
const uuid = /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/;
const headers = { "cache-control": "no-store", "x-robots-tag": "noindex", "x-content-type-options": "nosniff" };
const reply = (status, data = {}) => Response.json(data, { status, headers });

async function editor(auth) {
  if (!/^Bearer [A-Za-z0-9_.-]{20,4096}$/.test(auth)) return 401;
  const response = await fetch(origin + "/.netlify/identity/user", {
    headers: { authorization: auth, accept: "application/json" },
    redirect: "error", signal: AbortSignal.timeout(5000),
  });
  if (!response.ok) return [401, 403].includes(response.status) ? 401 : 503;
  const user = await response.json();
  const roles = user?.app_metadata?.roles;
  return user?.id && Array.isArray(roles) && roles.some(role => role === "editor" || role === "admin") ? 200 : 403;
}

async function github(path, data) {
  const response = await fetch("https://api.github.com/repos/" + repo + "/actions" + path, {
    method: data ? "POST" : "GET",
    headers: {
      authorization: "Bearer " + process.env.ADS_GITHUB_TOKEN,
      accept: "application/vnd.github+json",
      "user-agent": "cmyk-ads-post",
      "x-github-api-version": "2026-03-10",
      "content-type": "application/json",
    },
    body: data ? JSON.stringify(data) : undefined,
    redirect: "error", signal: AbortSignal.timeout(8000),
  });
  if (!response.ok) throw new Error("GitHub indisponível");
  return response.status === 204 ? {} : response.json();
}

async function describeRun(run) {
  if (!Number.isSafeInteger(run.id)) throw new Error("Execução inválida");
  const url = "https://github.com/" + repo + "/actions/runs/" + run.id;
  if (run.status !== "completed") return reply(202, { state: run.status === "in_progress" ? "processing" : "queued", url });
  if (run.conclusion !== "success") return reply(200, { state: "failed", url });

  const { jobs } = await github("/runs/" + run.id + "/jobs");
  const draft = jobs.find(job => job.conclusion === "success" && /^Rascunho · [a-z0-9]+(-[a-z0-9]+)*$/.test(job.name));
  return draft
    ? reply(200, { state: "draft", url, slug: draft.name.split(" · ")[1] })
    : reply(200, { state: "empty", url });
}

export default async function handle(request) {
  const { method, headers: input } = request;
  const url = new URL(request.url);
  if (!["GET", "POST"].includes(method)) return reply(405);
  // Apenas o painel publicado pode solicitar uma geração. Nunca confiar em papéis enviados pelo cliente.
  if (url.origin !== origin || (method === "POST" && input.get("origin") !== origin)
    || (input.has("origin") && input.get("origin") !== origin)
    || input.get("x-ads-post") !== "1" || (input.has("sec-fetch-site") && input.get("sec-fetch-site") !== "same-origin")) return reply(403);
  const id = url.searchParams.get("id");
  if (!uuid.test(id) || url.searchParams.size !== 1 || request.body) return reply(400);

  try {
    const status = await editor(input.get("authorization") || "");
    if (status !== 200) return reply(status);
    if (!process.env.ADS_GITHUB_TOKEN) return reply(503);
    if (method === "POST" && !(settings.enabled && settings.manualEnabled)) return reply(409);

    const list = await github(workflow + "/runs?event=workflow_dispatch&branch=" + branch + "&per_page=50");
    const run = list.workflow_runs.find(entry => entry.display_title === "Ads Post · " + id);
    if (run) return await describeRun(run);
    if (method === "GET") return reply(202, { state: "pending" });
    await github(workflow + "/dispatches", { ref: branch, inputs: { request_id: id } });
    return reply(202, { state: "queued" });
  } catch {
    return reply(502);
  }
}

export const config = { rateLimit: { windowLimit: 24, windowSize: 60, aggregateBy: ["ip", "domain"] } };
