import { apiDownload, apiRequest } from "./auth.js";

export function getDashboardData() {
  return apiRequest("/api/dashboard");
}

export function updateServiceRequestDetails(requestId, details) {
  return apiRequest(`/api/dashboard/requests/${encodeURIComponent(requestId)}`, {
    method: "PATCH",
    body: { details },
  });
}

export function cancelServiceRequest(requestId) {
  return apiRequest(`/api/dashboard/requests/${encodeURIComponent(requestId)}/cancel`, {
    method: "POST",
  });
}

export function markAllNotificationsRead() {
  return apiRequest("/api/dashboard/notifications/read-all", { method: "PATCH" });
}

function createServiceBody(serviceId, details) {
  const { resultFile, ...fields } = details;
  if (resultFile instanceof File) {
    const formData = new FormData();
    formData.append("serviceId", serviceId);
    formData.append("details", JSON.stringify(fields));
    formData.append("attachment", resultFile);
    return formData;
  }
  return { serviceId, details: fields };
}

export function initializePayment(kind, payload) {
  let body;
  if (kind === "service_payment") {
    body = createServiceBody(payload.serviceId, payload.details);
    if (body instanceof FormData) body.append("kind", kind);
    else body.kind = kind;
  } else {
    body = { kind, amountNaira: payload.amountNaira };
  }
  return apiRequest("/api/payments/initialize", { method: "POST", body });
}

export function payForServiceFromWallet(serviceId, details) {
  return apiRequest("/api/payments/wallet/service-payment", {
    method: "POST",
    body: createServiceBody(serviceId, details),
  });
}

export function verifyPayment(reference) {
  return apiRequest("/api/payments/verify", {
    method: "POST",
    body: { reference },
  });
}

export function getPaymentIssues() {
  return apiRequest("/api/payment-issues");
}

export function getDashboardNotifications() {
  return apiRequest("/api/dashboard/notifications");
}

export function submitPaymentIssue(formData) {
  return apiRequest("/api/payment-issues", {
    method: "POST",
    body: formData,
  });
}

export function createComplaint(requestId, report) {
  return apiRequest(`/api/dashboard/${encodeURIComponent(requestId)}/complaints`, {
    method: "POST",
    body: report,
  });
}

export function downloadRequestDocument(requestId) {
  return apiDownload(`/api/dashboard/requests/${encodeURIComponent(requestId)}/document`);
}
