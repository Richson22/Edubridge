import { getSessionTabId } from "./session-tab.js";

class ApiError extends Error {
  constructor(message, status) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

export async function apiRequest(path, { method = "GET", body } = {}) {
  const tabId = await getSessionTabId();
  const isFormData = typeof FormData !== "undefined" && body instanceof FormData;
  const headers = {
    "X-EduBridge-Tab": tabId,
    ...(body && !isFormData ? { "Content-Type": "application/json" } : {}),
  };
  let response;
  try {
    response = await fetch(path, {
      method,
      credentials: "include",
      headers,
      body: body ? (isFormData ? body : JSON.stringify(body)) : undefined,
    });
  } catch {
    throw new ApiError("Cannot reach EduBridge. Check that the backend is running.", 0);
  }

  if (!response.headers.get("content-type")?.includes("application/json")) {
    throw new ApiError("The backend returned an unexpected response. Check the API URL.", response.status);
  }

  let data;
  try {
    data = await response.json();
  } catch {
    throw new ApiError("The backend returned invalid JSON.", response.status);
  }

  if (!response.ok) {
    throw new ApiError(data.error || "The request could not be completed.", response.status);
  }

  return data;
}

export async function apiDownload(path) {
  const headers = { "X-EduBridge-Tab": await getSessionTabId() };
  let response;
  try {
    response = await fetch(path, { credentials: "include", headers });
  } catch {
    throw new ApiError("Cannot reach EduBridge. Check that the backend is running.", 0);
  }

  if (!response.ok) {
    let message = "The file could not be downloaded.";
    try {
      const data = await response.json();
      message = data.error || message;
    } catch {
      throw new ApiError(message, response.status);
    }
    throw new ApiError(message, response.status);
  }

  return response.blob();
}

export function registerAccount(credentials) {
  return apiRequest("/api/auth/register", { method: "POST", body: credentials });
}

export function signIn(credentials) {
  return apiRequest("/api/auth/login", { method: "POST", body: credentials });
}

export function signOut() {
  return apiRequest("/api/auth/logout", { method: "POST" });
}

export function getCurrentUser() {
  return apiRequest("/api/auth/me");
}

export function requestPasswordReset(email) {
  return apiRequest("/api/auth/forgot-password", {
    method: "POST",
    body: { email },
  });
}

export function resetPassword(token, password) {
  return apiRequest("/api/auth/reset-password", {
    method: "POST",
    body: { token, password },
  });
}
