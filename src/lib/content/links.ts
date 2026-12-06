/** Builds a tel: link from a phone number as people write it, e.g. "(+92) 327 2514632" -> "tel:+923272514632". */
export function telHref(phone: unknown): string | null {
  if (typeof phone !== "string") return null;
  const cleaned = phone.replace(/[^\d+]/g, "");
  return cleaned.replace(/\D/g, "").length >= 5 ? `tel:${cleaned}` : null;
}

/** Builds a mailto: link, or null when the text is not a plain email address (nothing unsafe is ever linked). */
export function mailtoHref(email: unknown): string | null {
  if (typeof email !== "string") return null;
  const value = email.trim();
  return /^[^\s@<>"'`]+@[^\s@<>"'`]+\.[^\s@<>"'`]+$/.test(value) ? `mailto:${value}` : null;
}

/** Valid destinations shared by the editor and public link rendering. */
export function isSiteDestination(value: string): boolean {
  const url = value.trim();
  if (!url || /[\\\x00-\x1f\x7f]/.test(url)) return false;
  if (url.startsWith("#") || /^\/(?!\/)/.test(url)) return true;
  if (/^https?:\/\//i.test(url)) {
    try {
      return Boolean(new URL(url).hostname);
    } catch {
      return false;
    }
  }
  if (/^mailto:/i.test(url)) {
    const address = url.slice(7).split("?")[0] ?? "";
    try {
      return decodeURIComponent(address).split(",").every((email) => Boolean(mailtoHref(email)));
    } catch {
      return false;
    }
  }
  return /^tel:\+?[0-9(). -]+$/i.test(url) && /[0-9]/.test(url);
}
