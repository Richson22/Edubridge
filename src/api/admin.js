import { apiRequest } from "./auth.js";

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
