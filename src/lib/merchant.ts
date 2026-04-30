import { getMerchantBySlug as getMerchant } from "@/db/repo";

export function getMerchantBySlug(slug: string) {
  return getMerchant(slug);
}

export function requireMerchant(slug: string) {
  const m = getMerchant(slug);
  if (!m) throw new Error(`Unknown merchant: ${slug}`);
  return m;
}
