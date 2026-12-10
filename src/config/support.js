export const WHATSAPP_SUPPORT_NUMBER = "2348129981503";

export function whatsappSupportLink(message = "Hello EduBridge Support, I need assistance.") {
  const url = new URL(`https://wa.me/${WHATSAPP_SUPPORT_NUMBER}`);
  url.searchParams.set("text", message);
  return url.toString();
}
