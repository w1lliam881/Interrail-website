import type { Locale } from "@/i18n/provider";
import type { Destination } from "./data";

export const dName = (d: Destination, l: Locale) => d.name[l];
export const dCountry = (d: Destination, l: Locale) => d.country[l];
export const dLine = (d: Destination, l: Locale) => d.line?.[l] ?? "";
