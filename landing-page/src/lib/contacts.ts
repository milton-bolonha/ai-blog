import business from "../../../content/settings/business.json" with { type: "json" };
import pricing from "../../content/home/pricing.json" with { type: "json" };

export const CONTACT_EMAIL = business.brandEmail;
const phoneDigits = business.brandPhone.replace(/\D/g, "");
export const WHATSAPP_URL = /^\d{8,15}$/.test(phoneDigits) ? `https://wa.me/${phoneDigits}` : "";

export const BOOK_SLUG = "arte-final-para-designers";

export const contactProducts = [
  { slug: BOOK_SLUG, name: "Arte-Final para Designers" },
  ...pricing.pricingSection.plans.map(({ slug, name }) => ({ slug, name })),
];

export function purchaseUrl(slug: string) {
  return "/contato/?produto=" + encodeURIComponent(slug);
}

export const ACQUISITION_URL = purchaseUrl(BOOK_SLUG);

export function purchaseMessage(product?: string | string[]) {
  if (product === BOOK_SLUG) {
    return "Olá! Quero comprar o livro Arte-Final para Designers. Como faço para garantir meu exemplar?";
  }
  const plan = pricing.pricingSection.plans.find(item => item.slug === product);
  if (!plan) return "";
  return plan.business
    ? `Olá! Gostaria de uma proposta do plano ${plan.name} para a minha equipe.`
    : `Olá! Quero comprar o ${plan.name}. Como posso fazer o pedido?`;
}
