import { CopyButton } from "@/components/commons/CopyButton";
import type { CityInquiry } from "@/lib/city-services";
import React, { useEffect, useRef, useState } from "react";
import { BOOK_SLUG, CONTACT_EMAIL, contactProducts, purchaseMessage, WHATSAPP_URL } from "@/lib/contacts";
import { CRM_CONTACT_PATH, submitContact } from "@/lib/submit-contact";
import { track } from "../../../../content/measurement/events.cjs";
import { FaEnvelope, FaWhatsapp, FaClipboardList } from "react-icons/fa";

const formEndpoint = process.env.NEXT_PUBLIC_NETLIFY_FUNCTION_URL;
const requestCallback = formEndpoint === CRM_CONTACT_PATH;
const emptyDetails = { name: "", email: "", whatsapp: "" };

export interface Contact {
  name: string;
  link: string;
  isMail?: boolean;
  isDownload?: boolean;
  isWhatsapp?: boolean;
}

export interface ContactSectionProps {
  contacts?: Contact[];
  title?: string;
  formTitle?: string;
  product?: string;
  cityInquiry?: CityInquiry;
  onProductChange?: (slug: string) => void;
  heading?: "h1" | "h2";
}

export default function ContactSection({
  contacts = [
    { name: CONTACT_EMAIL, link: CONTACT_EMAIL, isMail: true },
    ...(WHATSAPP_URL ? [{ name: "WhatsApp da escola", link: WHATSAPP_URL, isWhatsapp: true }] : []),
  ],
  heading: Heading = "h2",
  title = "Garanta Seu Exemplar",
  formTitle = "Fale com a Equipe",
  product = BOOK_SLUG,
  cityInquiry,
  onProductChange,
}: ContactSectionProps) {
  const [details, setDetails] = useState(emptyDetails);
  // Rascunhos existem somente enquanto este contato estiver aberto.
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const draftKey = cityInquiry?.id ?? product;
  const message = drafts[draftKey] ?? cityInquiry?.message ?? purchaseMessage(product);
  const subject = cityInquiry ? "subject=" + encodeURIComponent(cityInquiry.subject) + "&" : "";
  const PanelHeading = Heading === "h1" ? "h2" : "h3";
  const whatsappContact = contacts.find((contact) => contact.isWhatsapp);
  const emailContact = contacts.find((contact) => contact.isMail);
  const [status, setStatus] = useState<"idle" | "sending" | "success" | "error">("idle");
  const [chosenPanel, setActivePanel] = useState<"whatsapp" | "email" | "form" | null>(null);
  const activePanel = chosenPanel ?? (cityInquiry || !whatsappContact ? "form" : "whatsapp");

  const busy = useRef(false);
  const requestId = useRef<string | undefined>(undefined);
  const warning = useRef<HTMLParagraphElement>(null);

  useEffect(() => {
    if (status === "error" || status === "success") warning.current?.focus();
  }, [status]);

  function updateDraft(next: string) {
    setDrafts(previous => ({ ...previous, [draftKey]: next }));
    setStatus("idle");
  }

  function handleChange(event: React.ChangeEvent<HTMLInputElement>) {
    setDetails({ ...details, [event.target.name]: event.target.value });
    setStatus("idle");
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy.current) return;
    const form = event.currentTarget;
    if (!details.name.trim() || !message.trim()) {
      const invalid = !details.name.trim() ? "name" : "message";
      form.querySelector<HTMLElement>("#" + invalid)?.focus();
      return;
    }
    busy.current = true;
    setStatus("sending");
    try {
      const honeypot = String(new FormData(form).get("bot-field") ?? "");
      // Uma falha de rede pode acontecer depois da gravação. Repita com a mesma chave.
      if (requestCallback) requestId.current ??= crypto.randomUUID();
      await submitContact({ ...details, message, honeypot, product, requestId: requestId.current,
        cityId: cityInquiry?.cityId, serviceId: cityInquiry?.serviceId }, formEndpoint);
      requestId.current = undefined;
      setDetails(emptyDetails);
      setDrafts(previous => ({ ...previous, [draftKey]: "" }));
      setStatus("success");
    } catch {
      setStatus("error");
    } finally {
      busy.current = false;
    }
  }

  return (
    <div
      id="contato"
      data-contact="" data-product-id={product} data-city-id={cityInquiry?.cityId} data-service-id={cityInquiry?.serviceId}
      className="relative w-full flex flex-col bg-[#fbfbfb] text-zinc-900 pt-24 pb-20 overflow-hidden"
    >
      <div
        className="absolute inset-0 bg-cover bg-center bg-no-repeat"
        style={{ backgroundImage: "url('/bg-fundo-white.jpg')" }}
        aria-hidden="true"
      />
      <div className="grow flex flex-col max-w-7xl mx-auto px-3 min-[23rem]:px-6 w-full relative z-10">
        <div className="text-center mb-16">
          <div className="inline-block px-4 py-1.5 bg-zinc-900 rounded-full border border-zinc-400 mb-4 shadow-sm">
            <span className="text-xs font-bold text-[#ffd400] tracking-widest uppercase">
              Aquisição & Atendimento
            </span>
          </div>

          <Heading
            className="text-3xl sm:text-4xl md:text-5xl font-bold mb-4 text-zinc-950"
            style={{ fontFamily: "Federo, serif" }}
          >
            {title}
          </Heading>
          <p className="text-base text-zinc-600 max-w-2xl mx-auto font-sans">
            {cityInquiry?.subject ?? "Tire dúvidas sobre a compra do livro, os apps pedagógicos e o conteúdo de cada kit."}
          </p>
        </div>

        <div className="mx-auto w-full max-w-3xl">
          <div className="relative min-h-107.5 rounded-3xl border border-gray-200 bg-white/95 p-6 pb-24 shadow-lg md:p-10 md:pb-24">
            {onProductChange && (
              <div className="mb-5">
                <label htmlFor="produto" className="mb-2 block text-sm font-bold text-zinc-800">Assunto</label>
                <select id="produto" value={product} disabled={status === "sending"}
                  onChange={event => {
                    setStatus("idle");
                    if (event.target.value) track("select_item", { product_id: event.target.value, placement: "contact_selector" });
                    onProductChange(event.target.value);
                  }}
                  className="w-full rounded-xl border border-zinc-400 bg-white p-3 text-base text-zinc-900">
                  <option value="">Contato geral</option>
                  {contactProducts.map(item => <option value={item.slug} key={item.slug}>{item.name}</option>)}
                </select>
              </div>
            )}
            {activePanel === "whatsapp" && whatsappContact && (
              <form action={whatsappContact.link} method="get" target="_blank" rel="noopener noreferrer"
                onSubmit={() => track("whatsapp_click", { channel: "whatsapp", product_id: product,
                  city_id: cityInquiry?.cityId, service_id: cityInquiry?.serviceId })}
                className="@container flex min-h-82.5 flex-col items-start justify-center">
                <PanelHeading
                  className="w-full font-bold text-zinc-950"
                  style={{ fontFamily: "Federo, serif" }}
                >
                  <span className="flex items-center gap-[0.4em] text-[clamp(1rem,6.25cqi,1.5rem)] tracking-tight">
                    <FaWhatsapp aria-hidden="true" className="shrink-0 text-[1.4em] text-green-600" />
                    <span>Atendimento pelo WhatsApp</span>
                  </span>
                </PanelHeading>
                <label htmlFor="whatsapp-message" className="mt-5 mb-2 text-sm font-bold text-zinc-800">
                  Sua mensagem
                </label>
                <textarea id="whatsapp-message" name="text" rows={3} required
                  value={message}
                  onChange={event => updateDraft(event.target.value)}
                  aria-describedby="aviso-whatsapp"
                  placeholder="O que você gostaria de saber sobre o livro ou os kits?"
                  className="w-full rounded-xl border border-zinc-400 bg-white p-3.5 text-base text-zinc-900 focus-visible:outline-2 focus-visible:outline-zinc-900" />
                <p id="aviso-whatsapp" role="status" className="mt-2 text-sm text-zinc-600">
                  {message.trim() ? "Você pode editar a mensagem antes de continuar em uma nova aba." : "Escreva uma mensagem para continuar no WhatsApp."}
                </p>
                <button type="submit" disabled={!message.trim()}
                  className="mt-5 inline-flex items-center gap-3 rounded-full bg-[#09090b] px-7 py-3.5 text-xs font-bold uppercase tracking-wider text-[#ffd400] transition-colors hover:bg-[#ffd400] hover:text-black disabled:opacity-50">
                  Continuar no WhatsApp
                </button>
              </form>
            )}

            {activePanel === "email" && (
              <div className="flex min-h-82.5 flex-col items-center justify-center text-center">
                <FaEnvelope className="mb-5 text-5xl text-[#00a8c6]" />
                <PanelHeading
                  className="text-2xl font-bold text-zinc-950"
                  style={{ fontFamily: "Federo, serif" }}
                >
                  Atendimento por E-mail
                </PanelHeading>
                <p className="mt-3 max-w-md text-sm leading-relaxed text-zinc-600">
                  Envie sua dúvida e receba as informações do manual e
                  material complementar.
                </p>
                {emailContact && (
                  <div className="mt-7 flex items-center gap-3 rounded-xl bg-zinc-100 px-4 py-3 text-sm font-medium text-zinc-900">
                    <a href={`mailto:${emailContact.link}${message ? "?" + subject + "body=" + encodeURIComponent(message) : ""}`} className="underline">{emailContact.link}</a>
                    <CopyButton textToCopy={emailContact.link} />
                  </div>
                )}
              </div>
            )}

            {activePanel === "form" && (
              <div>
                <div className="mb-6 flex items-center gap-3">
                  <FaClipboardList className="text-2xl text-[#e4007d]" />
                  <div>
                    <PanelHeading
                      className="text-2xl font-bold text-zinc-950"
                      style={{ fontFamily: "Federo, serif" }}
                    >
                      {formTitle}
                    </PanelHeading>
                    <p className="text-xs text-zinc-500 font-sans">
                      {requestCallback
                        ? "A escola registrará sua solicitação e usará seu telefone para retornar o contato."
                        : "Preencha os dados para falar com a equipe."}
                    </p>
                  </div>
                </div>
                <form data-lead-form="" method="post" className="space-y-5" onSubmit={handleSubmit} aria-busy={status === "sending"}>
                  <label hidden>Deixe em branco<input type="text" name="bot-field" autoComplete="off" tabIndex={-1} /></label>
                  <div>
                    <label
                      htmlFor="name"
                      className="block text-xs uppercase tracking-wider font-bold text-zinc-700 mb-2 font-sans"
                    >
                      Nome Completo:
                    </label>
                    <input
                      type="text"
                      id="name"
                      name="name"
                      value={details.name}
                      autoComplete="name"
                      maxLength={100}
                      pattern={".*\\S.*"}
                      title="Informe seu nome."
                      disabled={status === "sending"}
                      onChange={handleChange}
                      className="w-full p-3.5 rounded-xl bg-white text-zinc-900 placeholder-zinc-400 border border-zinc-400 focus:outline-none focus:ring-2 focus:ring-[#ffd400] transition-all font-sans text-sm"
                      placeholder="Seu Nome Completo"
                      required
                    />
                  </div>
                  {requestCallback && <div>
                    <label htmlFor="telefone" className="block text-xs uppercase tracking-wider font-bold text-zinc-700 mb-2 font-sans">
                      Telefone com DDD
                    </label>
                    <input
                      type="tel"
                      id="telefone"
                      name="whatsapp"
                      autoComplete="tel"
                      value={details.whatsapp}
                      required
                      maxLength={24}
                      pattern={String.raw`(?:\+?55\s*)?\(?[1-9]\d\)?\s*(?:9\d{4}|[2-5]\d{3})[\s\-.]?\d{4}`}
                      title="Informe um telefone brasileiro com DDD, como (16) 91234-5678."
                      placeholder="(16) 91234-5678"
                      disabled={status === "sending"}
                      onChange={handleChange}
                      className="w-full p-3.5 rounded-xl bg-white text-zinc-900 placeholder-zinc-400 border border-zinc-400 focus:outline-none focus:ring-2 focus:ring-[#ffd400] transition-all font-sans text-sm"
                    />
                  </div>}
                  <div>
                    <label
                      htmlFor="email"
                      className="block text-xs uppercase tracking-wider font-bold text-zinc-700 mb-2 font-sans"
                    >
                      {requestCallback ? "E-mail (opcional)" : "E-mail Principal:"}
                    </label>
                    <input
                      type="email"
                      id="email"
                      name="email"
                      value={details.email}
                      autoComplete="email"
                      maxLength={254}
                      spellCheck={false}
                      disabled={status === "sending"}
                      onChange={handleChange}
                      className="w-full p-3.5 rounded-xl bg-white text-zinc-900 placeholder-zinc-400 border border-zinc-400 focus:outline-none focus:ring-2 focus:ring-[#ffd400] transition-all font-sans text-sm"
                      placeholder="seu.email@exemplo.com"
                      required={!requestCallback}
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="message"
                      className="block text-xs uppercase tracking-wider font-bold text-zinc-700 mb-2 font-sans"
                    >
                      Sua mensagem
                    </label>
                    <textarea
                      id="message"
                      name="message"
                      rows={4}
                      maxLength={requestCallback ? 1200 : undefined}
                      value={message}
                      disabled={status === "sending"}
                      aria-describedby="mensagem-aviso"
                      onChange={event => updateDraft(event.target.value)}
                      className="w-full p-3.5 rounded-xl bg-white text-zinc-900 placeholder-zinc-400 border border-zinc-400 focus:outline-none focus:ring-2 focus:ring-[#ffd400] transition-all resize-none font-sans text-sm"
                      placeholder="Ex: Sou designer freelancer e quero aprender a fechar arquivos para gráfica offset..."
                      required
                    />
                  </div>
                  <p id="mensagem-aviso" role="status" className="text-sm text-zinc-700">
                    {status !== "success" && !message.trim() && "Escreva sua mensagem antes de enviar."}
                  </p>
                  <button
                    type="submit"
                    disabled={status === "sending"}
                    className="w-full bg-[#09090b] text-[#ffd400] hover:bg-[#ffd400] hover:text-black font-bold py-4 px-6 rounded-xl transition-all duration-300 shadow-md uppercase tracking-wider text-xs"
                  >
                    {status === "sending" ? "Enviando…" : requestCallback ? "Solicitar retorno" : "Enviar mensagem"}
                  </button>
                  <p ref={warning} tabIndex={-1} role="status" className="text-sm text-zinc-700">
                    {status === "success" && (requestCallback
                      ? "Mensagem enviada. A equipe entrará em contato pelo telefone informado."
                      : "Mensagem enviada. A equipe responderá pelo e-mail informado.")}
                    {status === "error" && <>Falha no envio. Tente novamente ou escreva para <a className="underline" href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>.</>}
                  </p>
                </form>
              </div>
            )}

            <nav
              className="absolute bottom-5 left-1/2 flex -translate-x-1/2 items-center gap-2 rounded-2xl border border-zinc-300 bg-white/95 p-2 shadow-xl backdrop-blur-sm"
              aria-label="Opções de contato"
            >
              {whatsappContact && <button
                type="button"
                aria-pressed={activePanel === "whatsapp"} disabled={status === "sending"}
                onClick={() => setActivePanel("whatsapp")}
                aria-label="Abrir WhatsApp"
                className={`flex h-12 w-12 items-center justify-center rounded-xl transition-all duration-200 hover:-translate-y-1 hover:shadow-md ${activePanel === "whatsapp" ? "bg-green-600 text-white shadow-md" : "text-zinc-500 hover:bg-green-50 hover:text-green-600"}`}
              >
                <FaWhatsapp className="text-xl" />
              </button>}
              <button
                type="button"
                aria-pressed={activePanel === "email"} disabled={status === "sending"}
                onClick={() => setActivePanel("email")}
                aria-label="Abrir e-mail"
                className={`flex h-12 w-12 items-center justify-center rounded-xl transition-all duration-200 hover:-translate-y-1 hover:shadow-md ${activePanel === "email" ? "bg-[#00a8c6] text-white shadow-md" : "text-zinc-500 hover:bg-cyan-50 hover:text-[#00a8c6]"}`}
              >
                <FaEnvelope className="text-xl" />
              </button>
              <button
                type="button"
                aria-pressed={activePanel === "form"} disabled={status === "sending"}
                onClick={() => setActivePanel("form")}
                aria-label="Abrir formulário de contato"
                className={`flex h-12 w-12 items-center justify-center rounded-xl transition-all duration-200 hover:-translate-y-1 hover:shadow-md ${activePanel === "form" ? "bg-[#e4007d] text-white shadow-md" : "text-zinc-500 hover:bg-pink-50 hover:text-[#e4007d]"}`}
              >
                <FaClipboardList className="text-xl" />
              </button>
            </nav>
          </div>
        </div>
      </div>
    </div>
  );
}
