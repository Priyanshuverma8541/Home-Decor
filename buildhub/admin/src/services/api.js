import axios from "axios";

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || "http://localhost:8083",
  headers: { "Content-Type": "application/json" },
});

api.interceptors.request.use((cfg) => {
  const token = localStorage.getItem("bh_admin_token");
  if (token) cfg.headers.Authorization = `Bearer ${token}`;
  return cfg;
});
api.interceptors.response.use(
  (r) => r,
  (err) => {
    if (err.response?.status === 401) {
      localStorage.removeItem("bh_admin_token");
      localStorage.removeItem("bh_admin_user");
      window.location.href = "/login";
    }
    return Promise.reject(err);
  }
);

export const authAPI = {
  login: (d) => api.post("/api/auth/login", d),
  me:    ()  => api.get("/api/auth/me"),
};

export const projectAPI = {
  listAll: (params) => api.get("/api/projects/admin/all", { params }),
  detail:  (slug)   => api.get(`/api/projects/${slug}`),
  create:  (formData) => api.post("/api/projects", formData, { headers: { "Content-Type":"multipart/form-data" } }),
  update:  (id, formData) => api.put(`/api/projects/${id}`, formData, { headers: { "Content-Type":"multipart/form-data" } }),
  remove:  (id)     => api.delete(`/api/projects/${id}`),
  toggle:  (id)     => api.patch(`/api/projects/${id}/toggle`),
};

export const orderAPI = {
  list:   (params) => api.get("/api/orders", { params }),
  stats:  ()       => api.get("/api/orders/stats"),
  update: (id, body) => api.patch(`/api/orders/${id}`, body),
};

export const leadAPI = {
  list:   (params) => api.get("/api/leads", { params }),
  stats:  ()       => api.get("/api/leads/stats"),
  update: (id, body) => api.patch(`/api/leads/${id}`, body),
  remove: (id)     => api.delete(`/api/leads/${id}`),
};

export const settingsAPI = {
  get:         () => api.get("/api/settings/admin"),
  update:      (d) => api.put("/api/settings", d),
  uploadQR:    (formData) => api.post("/api/settings/upload-qr",    formData, { headers:{ "Content-Type":"multipart/form-data" }}),
  uploadPhoto: (formData) => api.post("/api/settings/upload-photo", formData, { headers:{ "Content-Type":"multipart/form-data" }}),
};

export default api;
