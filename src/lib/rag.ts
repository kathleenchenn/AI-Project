import { retrieveContext as retrieve, formatContext as fmt } from "@/db/repo";

export function retrieveContext(merchantId: string, query: string, k = 6) {
  return retrieve(merchantId, query, k);
}

export function formatContext(hits: ReturnType<typeof retrieve>) {
  return fmt(hits);
}
