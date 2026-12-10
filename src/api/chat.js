import { apiRequest } from "./auth.js";

export const CHAT_POLL_INTERVAL = 4000;

export function getStudentChat() {
  return apiRequest("/api/chat");
}

export function heartbeatStudentChat() {
  return apiRequest("/api/chat/presence", { method: "POST" });
}

export function sendStudentChatMessage(message) {
  return apiRequest("/api/chat/messages", {
    method: "POST",
    body: { message },
  });
}

export function getAdminChatConversations() {
  return apiRequest("/api/admin/chat/conversations");
}

export function heartbeatAdminChat() {
  return apiRequest("/api/admin/chat/presence", { method: "POST" });
}

export function getAdminChatMessages(conversationId) {
  return apiRequest(`/api/admin/chat/conversations/${encodeURIComponent(conversationId)}/messages`);
}

export function sendAdminChatMessage(conversationId, message) {
  return apiRequest(`/api/admin/chat/conversations/${encodeURIComponent(conversationId)}/messages`, {
    method: "POST",
    body: { message },
  });
}
