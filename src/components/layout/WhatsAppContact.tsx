import { WhatsappLogo } from "@phosphor-icons/react";
import { useSection } from "@/lib/content/content";

export function WhatsAppContact() {
  const { data, enabled } = useSection("site_whatsapp");
  const { data: contact } = useSection("contact_details");
  if (!enabled) return null;
  const configuredPhone = String(data["phone"] ?? "").trim();
  const existingLink = String(contact["whatsapp_url"] ?? "");
  const phone = configuredPhone
    ? configuredPhone.replace(/[+\s().-]/g, "")
    : existingLink.match(/^https:\/\/wa\.me\/([1-9]\d{6,14})(?:[/?#]|$)/i)?.[1] ?? "";
  if (!/^[1-9]\d{6,14}$/.test(phone)) return null;
  const message = String(data["message"] ?? "").trim();
  const href = `https://wa.me/${phone}${message ? `?text=${encodeURIComponent(message)}` : ""}`;
  return (
    <a
      href={href}
      aria-label="Chat with Recko Media on WhatsApp"
      className="recko-whatsapp fixed z-40 grid size-12 place-items-center rounded-full bg-acid text-black shadow-lg focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-acid"
      target="_blank"
      rel="noopener noreferrer"
    >
      <WhatsappLogo size={26} weight="bold" aria-hidden="true" />
    </a>
  );
}
