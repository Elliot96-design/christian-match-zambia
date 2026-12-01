import { isZambiaCountry } from "../../../shared/country-matching";

export const ZMW_PER_USD = 25;
export const CHAT_UNLOCK_ZMW = 35;
export const PREMIUM_FIRST_MONTH_ZMW = 75;
export const PREMIUM_MONTHLY_ZMW = 120;

/** The existing profile location is free-form; Zambia remains the safe default for legacy local profiles. */
export function isZambiaLocation(location?: string | null): boolean {
  return isZambiaCountry(location);
}

export function formatPrice(zmw: number, location?: string | null, zmwPerUsd = ZMW_PER_USD): string {
  if (isZambiaLocation(location)) return `K${zmw}`;
  return `$${(zmw / zmwPerUsd).toFixed(2)}`;
}
