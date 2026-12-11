import { apiDownload, apiRequest } from "./auth.js";

const formatDate = (date) => new Date(date).toLocaleDateString("en-GB", {
  day: "2-digit",
  month: "short",
  year: "numeric",
});

export async function getAdminDashboardData() {
  const result = await apiRequest("/api/admin/dashboard");
  return {
    ...result,
    orders: result.orders.map((order) => ({ ...order, date: formatDate(order.date) })),
    payments: result.payments.map((payment) => ({ ...payment, date: formatDate(payment.date) })),
    services: result.services.map((service) => ({
      ...service,
      fee: service.feeKobo == null ? null : service.feeKobo / 100,
    })),
  };
}

export async function updateAdminService(serviceId, changes) {
  const result = await apiRequest(`/api/admin/services/${encodeURIComponent(serviceId)}`, {
    method: "PATCH",
    body: changes,
  });
  return {
    ...result.service,
    fee: result.service.feeKobo == null ? null : result.service.feeKobo / 100,
  };
}

export async function updateAdminOrder(orderId, status, file, remark) {
  let body = { status };
  if (remark !== undefined) body.remark = remark;
  if (file) {
    body = new FormData();
    body.append("status", "Completed");
    body.append("document", file);
    if (remark !== undefined) body.append("remark", remark);
  }
  const result = await apiRequest(`/api/admin/orders/${encodeURIComponent(orderId)}`, {
    method: "PATCH",
    body,
  });
  return {
    ...result.order,
    date: formatDate(result.order.date),
  };
}

export async function setAdminStudentActive(studentId, active) {
  const result = await apiRequest(`/api/admin/students/${encodeURIComponent(studentId)}`, {
    method: "PATCH",
    body: { active },
  });
  return result.student;
}

export function getAdminPaymentIssues({ status = "All", q = "" } = {}) {
  const params = new URLSearchParams();
  if (status !== "All") params.set("status", status);
  if (q.trim()) params.set("q", q.trim());
  return apiRequest(`/api/admin/payment-issues?${params.toString()}`);
}

export function updateAdminPaymentIssue(issueId, changes) {
  return apiRequest(`/api/admin/payment-issues/${encodeURIComponent(issueId)}`, {
    method: "PATCH",
    body: changes,
  });
}

export function verifyAdminPaymentIssue(issueId, reason) {
  return apiRequest(`/api/admin/payment-issues/${encodeURIComponent(issueId)}/verify`, {
    method: "POST",
    body: { reason },
  });
}

export function verifyAdminPaymentReference(reference, reason) {
  return apiRequest("/api/admin/payments/verify-reference", {
    method: "POST",
    body: { reference, reason },
  });
}

export function refundAdminPaymentIssue(issueId, reason) {
  return apiRequest(`/api/admin/payment-issues/${encodeURIComponent(issueId)}/refund`, {
    method: "POST",
    body: { reason },
  });
}

export function submitAdminRefundBankDetails(issueId, accountNumber, bankId) {
  return apiRequest(`/api/admin/payment-issues/${encodeURIComponent(issueId)}/refund/bank-details`, {
    method: "POST",
    body: { accountNumber, bankId },
  });
}

export function downloadAdminPaymentReceipt(issueId) {
  return apiDownload(`/api/admin/payment-issues/${encodeURIComponent(issueId)}/receipt`);
}
