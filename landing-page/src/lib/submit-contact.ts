interface ContactMessage {
  name: string;
  email: string;
  message: string;
  honeypot?: string;
}

export async function submitContact({ name, email, message, honeypot = "" }: ContactMessage, functionUrl?: string) {
  if (honeypot) throw new Error("Envio inválido.");
  const request: RequestInit = { method: "POST", mode: "same-origin" };
  let target = "/__forms.html";
  if (functionUrl) {
    const url = new URL(functionUrl, window.location.origin);
    if (url.origin !== window.location.origin || url.username || url.password) {
      throw new Error("O endereço de contato deve pertencer ao site.");
    }
    target = url.href;
    request.headers = { "Content-Type": "application/json" };
    request.body = JSON.stringify({ name, email, message });
  } else {
    request.headers = { "Content-Type": "application/x-www-form-urlencoded" };
    request.body = new URLSearchParams({ "form-name": "contato", "bot-field": honeypot, name, email, message }).toString();
  }
  const response = await fetch(target, request);
  if (!response.ok) throw new Error("O envio da mensagem falhou.");
}
