const rawBase = import.meta.env.VITE_API_URL || "";
const BASE_URL = rawBase.endsWith("/") ? rawBase.slice(0, -1) : rawBase;
const API_BASE = `${BASE_URL}/api/v1`;
const TOKEN_KEY = "twobirr_auth_token";

export function getAuthToken() {
  try {
    return localStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
}

export function setAuthToken(token) {
  try {
    if (token) {
      localStorage.setItem(TOKEN_KEY, token);
    }
  } catch {
    // ignore storage errors
  }
}

export function clearAuthToken() {
  try {
    localStorage.removeItem(TOKEN_KEY);
  } catch {
    // ignore storage errors
  }
}

async function request(path, options = {}) {
  const isFormData = options.body instanceof FormData;
  const token = getAuthToken();
  const headers = {
    ...(isFormData ? {} : { "Content-Type": "application/json" }),
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...(options.headers || {})
  };

  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
    credentials: "include"
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const message = data?.error?.message || `Request failed (${res.status})`;
    const err = new Error(message);
    err.code = data?.error?.code;
    err.status = res.status;
    throw err;
  }
  return data;
}

export const api = {
  // Auth
  register: (body) => request("/auth/register", { method: "POST", body: JSON.stringify(body) }),
  login: (body) => request("/auth/login", { method: "POST", body: JSON.stringify(body) }),
  logout: () => request("/auth/logout", { method: "POST" }),
  me: () => request("/auth/me"),

  // Draws & Tickets
  getDraws: (status) => request(`/draws${status ? `?status=${status}` : ""}`),
  getDraw: (id) => request(`/draws/${id}`),
  getResults: () => request("/results"),
  buyTicket: (drawId, selectedNumber) =>
    request(`/draws/${drawId}/tickets`, {
      method: "POST",
      body: JSON.stringify({ selectedNumber })
    }),
  getMyTickets: () => request("/me/tickets"),

  // Wallet & Screenshot Deposits
  getPaymentAccounts: () => request("/wallet/payment-accounts"),
  submitDeposit: (formData) =>
    request("/wallet/deposits", { method: "POST", body: formData }),
  getMyDeposits: () => request("/wallet/deposits"),
  submitWithdrawal: (body) =>
    request("/wallet/withdrawals", { method: "POST", body: JSON.stringify(body) }),
  getMyWithdrawals: () => request("/wallet/withdrawals"),

  // Admin
  adminGetDeposits: (status) => request(`/admin/deposits${status ? `?status=${status}` : ""}`),
  adminApproveDeposit: (id, adminNote) =>
    request(`/admin/deposits/${id}/approve`, {
      method: "POST",
      body: JSON.stringify({ adminNote })
    }),
  adminRejectDeposit: (id, adminNote) =>
    request(`/admin/deposits/${id}/reject`, {
      method: "POST",
      body: JSON.stringify({ adminNote })
    }),
  adminGetWithdrawals: (status) => request(`/admin/withdrawals${status ? `?status=${status}` : ""}`),
  adminPayWithdrawal: (id, payoutRef) =>
    request(`/admin/withdrawals/${id}/pay`, {
      method: "POST",
      body: JSON.stringify({ payoutRef })
    }),
  adminRejectWithdrawal: (id, adminNote) =>
    request(`/admin/withdrawals/${id}/reject`, {
      method: "POST",
      body: JSON.stringify({ adminNote })
    }),
  adminGetDraws: () => request("/admin/draws"),
  adminCreateDraw: (body) =>
    request("/admin/draws", { method: "POST", body: JSON.stringify(body) }),
  adminOpenDraw: (id) => request(`/admin/draws/${id}/open`, { method: "POST" }),
  adminCloseDraw: (id) => request(`/admin/draws/${id}/close`, { method: "POST" }),
  adminSimulateDraw: (id) => request(`/admin/draws/${id}/simulate`, { method: "POST" }),
  adminPublishDraw: (id) => request(`/admin/draws/${id}/publish`, { method: "POST" })
};
