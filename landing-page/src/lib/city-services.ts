import { directory, indexableCityIds } from "./city-directory.cjs";

export interface Destination {
  id: string;
  name: string;
  localDetails?: string;
  serviceIds?: string[];
  indexable?: boolean;
}
export interface CityService {
  id: string;
  name: string;
  description: string;
  product: string;
}
type Query = Record<string, string | string[] | undefined>;
export const cities: Destination[] = directory.cities;
const services: CityService[] = directory.services;
export const publicCities = indexableCityIds(cities);
export const cityPath = (city?: Destination) => city ? `/cities/${city.id}/` : "/cities/";

export function cityByNameOrId(value: Query[string]) {
  return cities.find(city => city.id === value || city.name === value);
}

export function cityServices(city?: Destination) {
  const ids = city?.serviceIds;
  return ids?.length ? services.filter(service => ids.includes(service.id)) : services;
}

const locationPattern = new RegExp("^[\\p{L}][\\p{L} ',’-]{1,79}$", "u");
export function otherLocation(value: Query[string]) {
  if (typeof value !== "string") return "";
  const name = value.normalize("NFC").trim();
  return locationPattern.test(name) ? name : "";
}

export function inquiryFor(city: Destination | undefined, service: CityService, other = "") {
  const destination = city?.name || otherLocation(other);
  const cityId = city?.id ?? "outra";
  const params = new URLSearchParams({ produto: service.product, cidade: cityId, servico: service.id });
  if (!city && destination) params.set("localidade", destination);
  const subject = [service.name, destination].filter(Boolean).join(" · ");
  const message = [
    "Olá! Gostaria de informações sobre " + service.name + ".",
    destination ? "Cidade ou região: " + destination + "." : "Cidade ou região: a informar.",
    "Podem confirmar a disponibilidade e as condições?",
  ].join("\n");
  return {
    id: params.toString(), cityId, serviceId: service.id, subject, message,
    url: "/contato/?" + params.toString(),
  };
}

export type CityInquiry = ReturnType<typeof inquiryFor>;

export function inquiryFromQuery({ cidade, servico, produto, localidade }: Query) {
  const city = cities.find(entry => entry.id === cidade);
  if (!city && cidade !== "outra") return;
  const service = cityServices(city).find(entry => entry.id === servico && entry.product === produto);
  if (service) return inquiryFor(city, service, otherLocation(localidade));
}
