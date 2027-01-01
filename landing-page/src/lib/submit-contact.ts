import { contactFields, track } from "../../../content/measurement/events.cjs";

interface ContactMessage {
  name: string;
  email: string;
  message: string;
  honeypot?: string;
  product?: string;
  cityId?: string;
  serviceId?: string;
}

export async function submitContact({ name, email, message, honeypot = "", product = "", cityId, serviceId }: ContactMessage, functionUrl?: string) {
  if (honeypot) throw new Error("Envio inválido.");
  const origin = contactFields({ product_id: product, channel: "form", city_id: cityId, service_id: serviceId });
  const fields = { name, email, message, ...origin, lead_id: globalThis.crypto?.randomUUID?.() || "" };
  const request: RequestInit = { method: "POST", mode: "same-origin" };
  let target = "/__forms.html";
  if (functionUrl) {
    const url = new URL(functionUrl, window.location.origin);
    if (url.origin !== window.location.origin || url.username || url.password) {
      throw new Error("O endereço de contato deve pertencer ao site.");
    }
    target = url.href;
    request.headers = { "Content-Type": "application/json" };
    request.body = JSON.stringify(fields);
  } else {
    request.headers = { "Content-Type": "application/x-www-form-urlencoded" };
    request.body = new URLSearchParams({ "form-name": "contato", "bot-field": honeypot, ...fields }).toString();
  }
  const response = await fetch(target, request);
  if (!response.ok) throw new Error("O envio da mensagem falhou.");
  track("generate_lead", origin);
}
