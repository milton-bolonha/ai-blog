import { contactFields, track } from "../../../content/measurement/events.cjs";

export const CRM_CONTACT_PATH = "/receber/contato";

interface ContactMessage {
  name: string;
  email: string;
  message: string;
  honeypot?: string;
  product?: string;
  cityId?: string;
  serviceId?: string;
  whatsapp?: string;
  requestId?: string;
}

async function requestCallback({ name, email, message, product, whatsapp, requestId }: ContactMessage) {
  if (!whatsapp?.trim() || !requestId) throw new Error("Contato incompleto.");
  const response = await fetch(CRM_CONTACT_PATH, {
    method: "POST", mode: "same-origin", credentials: "omit", redirect: "error",
    headers: { "Content-Type": "application/json", "Idempotency-Key": requestId },
    body: JSON.stringify({ name, email, whatsapp, message, assunto: product || "geral", "bot-field": "" }),
  });
  if (!response.ok || (await response.json())?.received !== true) {
    throw new Error("Não foi possível confirmar o pedido de retorno.");
  }
}

export async function submitContact(contact: ContactMessage, functionUrl?: string) {
  const { name, email, message, honeypot = "", product = "", cityId, serviceId } = contact;
  if (honeypot) throw new Error("Envio inválido.");
  const origin = contactFields({ product_id: product, channel: "form", city_id: cityId, service_id: serviceId });
  if (functionUrl === CRM_CONTACT_PATH) {
    await requestCallback(contact);
    track("generate_lead", origin);
    return;
  }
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
