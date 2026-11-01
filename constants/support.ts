/**
 * Contact + legal links. These were hard-coded placeholders
 * (`wa.me/TODO_SUPPORT_NUMBER`, `…example/TODO-privacy-policy`) that opened
 * dead pages. They now come from environment variables and every row that
 * uses one is HIDDEN until it is configured — see .env.example.
 */
const digits = (process.env.EXPO_PUBLIC_SUPPORT_WHATSAPP ?? '').replace(/\D/g, '');

/** WhatsApp chat link for payment/account support, or null if not configured. */
export function supportWhatsAppUrl(text?: string): string | null {
  if (!digits) return null;
  return `https://wa.me/${digits}${text ? `?text=${encodeURIComponent(text)}` : ''}`;
}

export const PRIVACY_POLICY_URL: string | null = process.env.EXPO_PUBLIC_PRIVACY_URL?.trim() || null;
export const TERMS_URL: string | null = process.env.EXPO_PUBLIC_TERMS_URL?.trim() || null;
