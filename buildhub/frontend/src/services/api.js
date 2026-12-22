import axios from "axios";

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || "http://localhost:8083",
  headers: { "Content-Type": "application/json" },
});

export const projectAPI = {
  list:   (p)    => api.get("/api/projects", { params: p }),
  detail: (slug) => api.get(`/api/projects/${slug}`),
};

export const orderAPI = {
  create:  (d) => api.post("/api/orders", d),
  lookup:  (orderNumber) => api.get(`/api/orders/lookup/${orderNumber}`),
};

export const leadAPI = {
  create: (d) => api.post("/api/leads", d),
};

export const settingsAPI = {
  get:            ()      => api.get("/api/settings"),
  validateCoupon: (body)  => api.post("/api/settings/validate-coupon", body),
};

export default api;
