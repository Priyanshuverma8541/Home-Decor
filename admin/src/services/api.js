import axios from "axios";

const productionApi = "https://home-decor-0rfj.onrender.com";
const configuredApi = import.meta.env.VITE_API_URL || (import.meta.env.PROD ? productionApi : "http://localhost:8081");
export const API_BASE_URL = (import.meta.env.PROD && /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?(\/|$)/i.test(configuredApi) ? productionApi : configuredApi).replace(/\/api\/?$/, "").replace(/\/+$/, "");
const api = axios.create({
  baseURL: API_BASE_URL,
  withCredentials: true,
  headers: { "Content-Type": "application/json" },
});

api.interceptors.request.use((cfg) => {
  const token = localStorage.getItem("sl_admin_token");
  if (token) cfg.headers.Authorization = `Bearer ${token}`;
  return cfg;
});

api.interceptors.response.use(
  (r) => r,
  (err) => {
    if (err.response?.status === 401) {
      localStorage.removeItem("sl_admin_token");
      localStorage.removeItem("sl_admin_user");
      window.location.href = "/login";
    }
    return Promise.reject(err);
  }
);

export const authAPI = {
  // Keep the established admin login route so existing deployments/backends remain compatible.
  login: (d) => api.post("/api/auth/login", d),
  me:    ()  => api.get("/api/auth/me"),
};
export const productAPI = {
  getAll:  (p) => api.get("/api/products", { params: p }),
  getOne:  (id)=> api.get(`/api/products/${id}`),
  create:  (d) => api.post("/api/products", d, { headers: { "Content-Type": "multipart/form-data" } }),
  update:  (id, d) => api.put(`/api/products/${id}`, d, { headers: { "Content-Type": "multipart/form-data" } }),
  remove:  (id)=> api.delete(`/api/products/${id}`),
  toggle:  (id)=> api.patch(`/api/products/${id}/toggle`),
};
export const shopCommerceAPI = {
  shops: (params) => api.get("/api/admin/shops", { params }),
  createShop: (data) => api.post("/api/admin/shops", data),
  updateShop: (id, data) => api.put(`/api/admin/shops/${id}`, data),
  deleteShop: (id) => api.delete(`/api/admin/shops/${id}`),
  setShopActive: (id, isActive) => api.patch(`/api/admin/shops/${id}/active`, { isActive }),
  products: (params) => api.get("/api/admin/products", { params }),
  updateProduct: (id, data) => api.put(`/api/admin/products/${id}`, data),
  approveProduct: (id, status) => api.patch(`/api/admin/products/${id}/approval`, { status }),
  shopAnalytics: () => api.get("/api/admin/analytics/shops"),
  leads: (params) => api.get("/api/admin/marketing/leads", { params }),
  createLead: (data) => api.post("/api/admin/marketing/leads", data),
  updateLead: (id, data) => api.put(`/api/admin/marketing/leads/${id}`, data),
  deleteLead: (id) => api.delete(`/api/admin/marketing/leads/${id}`),
  templates: () => api.get("/api/admin/marketing/templates"),
  createTemplate: (data) => api.post("/api/admin/marketing/templates", data),
  updateTemplate: (id, data) => api.put(`/api/admin/marketing/templates/${id}`, data),
  deleteTemplate: (id) => api.delete(`/api/admin/marketing/templates/${id}`),
  logSend: (data) => api.post("/api/admin/marketing/log-send", data),
};
export const orderAPI = {
  getAll:      (p) => api.get("/api/orders", { params: p }),
  analytics:   ()  => api.get("/api/orders/analytics"),
  updateStatus:(id, d) => api.patch(`/api/orders/${id}/status`, d),
};
export const leadAPI = {
  getAll:  (p) => api.get("/api/leads", { params: p }),
  getStats:()  => api.get("/api/leads/stats"),
  create:  (d) => api.post("/api/leads", d),
  update:  (id, d) => api.patch(`/api/leads/${id}`, d),
  remove:  (id)=> api.delete(`/api/leads/${id}`),
  whatsappContacts: (params) => api.get("/api/leads/whatsapp-marketing", { params }),
  addWhatsAppContact: (data) => api.post("/api/leads/whatsapp-marketing", data),
  updateWhatsAppConsent: (id, enabled) => api.patch(`/api/leads/whatsapp-marketing/${id}/consent`, { enabled }),
};
export const userAPI = {
  getAll:          (p) => api.get("/api/users", { params: p }),
  getDelivery:     (p) => api.get("/api/users/delivery", { params: p }),
  createPartner:   (d) => api.post("/api/users/partner", d),
  update:          (id, d) => api.patch(`/api/users/${id}`, d),
  toggle:          (id)=> api.patch(`/api/users/${id}/toggle`),
};
export const developerAccessAPI = {
  list: () => api.get("/api/users/admin/developers"),
  create: (data) => api.post("/api/users/admin/developers", data),
  update: (id, data) => api.patch(`/api/users/admin/developers/${encodeURIComponent(id)}`, data),
};
export const campaignAPI = {
  getAll:  ()  => api.get("/api/campaigns"),
  create:  (d) => api.post("/api/campaigns", d, { headers: { "Content-Type": "multipart/form-data" } }),
  update:  (id, d) => api.put(`/api/campaigns/${id}`, d, { headers: { "Content-Type": "multipart/form-data" } }),
  send:    (id)=> api.post(`/api/campaigns/${id}/send`),
  remove:  (id)=> api.delete(`/api/campaigns/${id}`),
};
export const settingsAPI = {
  get:      ()  => api.get("/api/settings/admin"),
  update:   (d) => api.put("/api/settings", d),
  uploadQR: (d) => api.post("/api/settings/qr", d, { headers: { "Content-Type": "multipart/form-data" } }),
};
export const siteConfigAPI = { get: () => api.get("/api/site-config/admin"), save: (data) => api.put("/api/site-config", data) };
export const sitePagesAPI = {
  list: () => api.get("/api/site-pages/admin/routes"),
  create: (data) => api.post("/api/site-pages/admin/create", data),
  history: (routeKey) => api.get("/api/site-pages/admin/history", { params: { routeKey } }),
  rollback: (routeKey, revision) => api.post("/api/site-pages/admin/rollback", { routeKey, revision }),
  save: (routeKey, data) => api.put(`/api/site-pages/admin/${encodeURIComponent(routeKey)}`, data),
  upload: (data) => api.post("/api/site-pages/admin/upload", data, { headers: { "Content-Type": "multipart/form-data" } }),
  generateCopy: (prompt) => api.post("/api/site-pages/admin/ai-copy", { prompt }),
};

export const marketplaceAPI = {
  summary:    () => api.get("/api/marketplace/admin/summary"),
  listings:   (status) => api.get("/api/marketplace/admin/listings", { params: status ? { status } : {} }),
  moderate:   (id, data) => api.patch(`/api/marketplace/admin/listings/${id}`, data),
  categories: () => api.get("/api/marketplace/admin/categories"),
 addCategory:(data) => api.post("/api/marketplace/admin/categories", data),
  updateCategory:(id, data) => api.patch(`/api/marketplace/admin/categories/${id}`, data),
};

export const marketingAPI = {
  dashboard: () => api.get("/api/marketing/dashboard"),
  audiences: () => api.get("/api/marketing/audiences"),
  createAudience: (data) => api.post("/api/marketing/audiences", data),
  updateAudience: (id, data) => api.patch(`/api/marketing/audiences/${encodeURIComponent(id)}`, data),
  deleteAudience: (id) => api.delete(`/api/marketing/audiences/${encodeURIComponent(id)}`),
  integrations: () => api.get("/api/marketing/integrations"),
};

export const overviewAPI = {
  get: () => api.get("/api/overview/admin"),
};
export const websiteOperationsAPI = {
  health: () => api.get("/api/website-operations/health"),
  todos: () => api.get("/api/website-operations/todos"),
  createTodo: (data) => api.post("/api/website-operations/todos", data),
  updateTodo: (id, data) => api.patch(`/api/website-operations/todos/${encodeURIComponent(id)}`, data),
  deleteTodo: (id) => api.delete(`/api/website-operations/todos/${encodeURIComponent(id)}`),
};

export const developmentDeskAPI = {
  summary: () => api.get("/api/development-desk/summary"),
  tasks: (params = {}) => api.get("/api/development-desk/tasks", { params }),
  getTask: (id) => api.get(`/api/development-desk/tasks/${encodeURIComponent(id)}`),
  createTask: (data) => api.post("/api/development-desk/tasks", data),
  updateTask: (id, data) => api.patch(`/api/development-desk/tasks/${encodeURIComponent(id)}`, data),
  addComment: (id, content) => api.post(`/api/development-desk/tasks/${encodeURIComponent(id)}/comments`, { content }),
  uploadAttachment: (id, file) => { const body = new FormData(); body.append("file", file); return api.post(`/api/development-desk/tasks/${encodeURIComponent(id)}/attachments`, body, { headers: { "Content-Type": "multipart/form-data" } }); },
  downloadAttachment: (id, attachmentId) => api.get(`/api/development-desk/tasks/${encodeURIComponent(id)}/attachments/${encodeURIComponent(attachmentId)}/download`, { responseType: "blob" }),
  deleteAttachment: (id, attachmentId) => api.delete(`/api/development-desk/tasks/${encodeURIComponent(id)}/attachments/${encodeURIComponent(attachmentId)}`),
  assignees: () => api.get("/api/development-desk/assignees"),
  assistant: (message) => api.post("/api/development-desk/assistant", { message }),
};

export const privacyAPI = {
  summary: () => api.get("/api/privacy/admin/summary"),
  consents: (params) => api.get("/api/privacy/admin/consents", { params }),
  removeConsent: (id) => api.delete(`/api/privacy/admin/consents/${id}`),
};

export const deviceIntelligenceAPI = {
  overview: () => api.get("/api/device-intelligence/admin/overview"),
  createPairing: () => api.post("/api/device-intelligence/admin/pairings"),
  disconnect: (deviceId) => api.delete(`/api/device-intelligence/admin/devices/${encodeURIComponent(deviceId)}`),
  revokeCapability: (deviceId, capability) => api.patch(`/api/device-intelligence/admin/devices/${encodeURIComponent(deviceId)}/capabilities/${encodeURIComponent(capability)}/revoke`),
  proposeAction: (deviceId, data) => api.post(`/api/device-intelligence/admin/devices/${encodeURIComponent(deviceId)}/actions`, data),
  actions: (deviceId) => api.get(`/api/device-intelligence/admin/devices/${encodeURIComponent(deviceId)}/actions`),
};

export const pagesAPI = {
  getAll: () => api.get("/api/pages/admin"),
  templates: () => api.get("/api/pages/admin/templates"),
  createTemplate: (data) => api.post("/api/pages/admin/templates", data),
  updateTemplate: (id, data) => api.patch(`/api/pages/admin/templates/${id}`, data),
  deleteTemplate: (id) => api.delete(`/api/pages/admin/templates/${id}`),
  getOne: (id) => api.get(`/api/pages/admin/${id}`),
  create: (data) => api.post("/api/pages/admin", data),
  update: (id, data) => api.patch(`/api/pages/admin/${id}`, data),
  publish: (id) => api.post(`/api/pages/admin/${id}/publish`),
  unpublish: (id) => api.post(`/api/pages/admin/${id}/unpublish`),
  archive: (id) => api.post(`/api/pages/admin/${id}/archive`),
  duplicate: (id) => api.post(`/api/pages/admin/${id}/duplicate`),
  uploadHtml: (data) => api.post("/api/pages/admin/upload-html", data, { headers: { "Content-Type": "multipart/form-data" } }),
  analytics: (id) => api.get(`/api/pages/admin/${id}/analytics`),
  versions: (id) => api.get(`/api/pages/admin/${id}/versions`),
  restore: (id, version) => api.post(`/api/pages/admin/${id}/versions/${version}/restore`),
  previewToken: (id) => api.post(`/api/pages/admin/${id}/preview-token`),
};

export const partnerBusinessAPI = {
  getAll: (params) => api.get("/api/partner-businesses/admin", { params }),
  create: (data) => api.post("/api/partner-businesses/admin", data),
  update: (id, data) => api.patch(`/api/partner-businesses/admin/${id}`, data),
};

export const pushAPI = {
  summary: (appId) => api.get("/api/push/admin/summary", { params: appId ? { appId } : {} }),
  subscribers: (appId) => api.get("/api/push/admin/subscribers", { params: appId ? { appId } : {} }),
  createCampaign: (data) => api.post("/api/push/admin/campaigns", data),
  updateCampaign: (id, data, appId) => api.patch(`/api/push/admin/campaigns/${id}`, data, { params: appId ? { appId } : {} }),
  deleteCampaign: (id, appId) => api.delete(`/api/push/admin/campaigns/${id}`, { params: appId ? { appId } : {} }),
  sendCampaign: (id, appId) => api.post(`/api/push/admin/campaigns/${id}/send`, appId ? { appId } : {}, { params: appId ? { appId } : {} }),
  cancelCampaign: (id, appId) => api.post(`/api/push/admin/campaigns/${id}/cancel`, appId ? { appId } : {}, { params: appId ? { appId } : {} }),
  test: (data) => api.post("/api/push/admin/test", data, { params: data?.appId ? { appId: data.appId } : {} }),
};

export const growthLivingsAPI = {
  settings: () => api.get("/api/growth-livings/admin/settings"),
  updateSettings: (data) => api.put("/api/growth-livings/admin/settings", data),
  candidates: () => api.get("/api/growth-livings/admin/candidates"),
  createCandidate: (data) => api.post("/api/growth-livings/admin/candidates", data),
  updateCandidate: (slug, data) => api.patch(`/api/growth-livings/admin/candidates/${encodeURIComponent(slug)}`, data),
  companies: () => api.get("/api/growth-livings/admin/companies"),
  createCompany: (data) => api.post("/api/growth-livings/admin/companies", data),
  updateCompany: (id, data) => api.patch(`/api/growth-livings/admin/companies/${encodeURIComponent(id)}`, data),
  jobs: () => api.get("/api/growth-livings/admin/jobs"),
  createJob: (data) => api.post("/api/growth-livings/admin/jobs", data),
  updateJob: (id, data) => api.patch(`/api/growth-livings/admin/jobs/${encodeURIComponent(id)}`, data),
  applications: () => api.get("/api/growth-livings/admin/applications"),
  updateApplication: (id, data) => api.patch(`/api/growth-livings/admin/applications/${encodeURIComponent(id)}`, data),
  uploadAsset: (form) => api.post("/api/growth-livings/admin/media", form, { headers: { "Content-Type": "multipart/form-data" } }),
};

export const portfolioBuilderAPI = {
  projects: () => api.get("/api/portfolio-builder/admin/projects"),
  updateProject: (id, data) => api.patch(`/api/portfolio-builder/admin/projects/${encodeURIComponent(id)}`, data),
};

export const explorerHRAPI = {
  contacts: (params) => api.get("/api/explorer/admin/hr/contacts", { params }),
  createContact: (data) => api.post("/api/explorer/admin/hr/contacts", data),
  updateContact: (id, data) => api.patch(`/api/explorer/admin/hr/contacts/${encodeURIComponent(id)}`, data),
  activities: (id) => api.get(`/api/explorer/admin/hr/contacts/${encodeURIComponent(id)}/activities`),
  addActivity: (id, data) => api.post(`/api/explorer/admin/hr/contacts/${encodeURIComponent(id)}/activities`, data),
};
export const careerGrowthAdminAPI = {
  summary: () => api.get("/api/career-growth/summary"),
  companies: (params) => api.get("/api/career-growth/companies", { params }),
  importStarterCompanies: () => api.post("/api/career-growth/companies/import-starter"),
  createCompany: (data) => api.post("/api/career-growth/companies", data),
  updateCompany: (id, data) => api.patch(`/api/career-growth/companies/${id}`, data),
  jobs: (params) => api.get("/api/career-growth/jobs", { params }),
  createJob: (data) => api.post("/api/career-growth/jobs", data),
  updateJob: (id, data) => api.patch(`/api/career-growth/jobs/${id}`, data),
  applications: (params) => api.get("/api/career-growth/applications", { params }),
};
export const skillUpAdminAPI = {
  content: () => api.get("/api/skillup/admin/content"),
  create: (data) => api.post("/api/skillup/admin/content", data),
  update: (id, data) => api.patch(`/api/skillup/admin/content/${id}`, data),
  seed: () => api.post("/api/skillup/admin/seed-starter"),
};
export const earnAdminAPI = {
  opportunities: () => api.get("/api/earn/admin/opportunities"),
  create: (data) => api.post("/api/earn/admin/opportunities", data),
  update: (id, data) => api.patch(`/api/earn/admin/opportunities/${id}`, data),
};
export const walletAdminAPI = {
  purchases: () => api.get("/api/wallet/admin/purchases"),
  updatePurchase: (id, data) => api.patch(`/api/wallet/admin/purchases/${id}`, data),
  withdrawals: () => api.get("/api/wallet/admin/withdrawals"),
  updateWithdrawal: (id, data) => api.patch(`/api/wallet/admin/withdrawals/${id}`, data),
};

export const audienceAPI = {
  getAll: () => api.get("/api/audience/admin"),
};

export const audienceExperienceAdminAPI = {
  live: () => api.get("/api/audience-experience/admin/live"),
  activity: () => api.get("/api/audience-experience/admin/activity"),
  analytics: (period) => api.get("/api/audience-experience/admin/analytics", { params: { period } }),
  reviews: () => api.get("/api/audience-experience/admin/reviews"),
  moderateReview: (id, status) => api.patch(`/api/audience-experience/admin/reviews/${encodeURIComponent(id)}`, { status }),
  preferences: () => api.get("/api/audience-experience/admin/preferences"),
};

export const livingsAILearningAdminAPI = {
  questions: () => api.get("/api/livings-ai/learning/questions"),
  deleteQuestion: (id) => api.delete(`/api/livings-ai/learning/questions/${encodeURIComponent(id)}`),
  generateDrafts: () => api.post("/api/livings-ai/learning/questions/generate-drafts", {}),
};

export const savinexaAPI = {
  talent: () => api.get("/api/savinexa/admin/talent"),
  createJob: (data) => api.post("/api/savinexa/admin/jobs", data),
  updateJob: (id, data) => api.patch(`/api/savinexa/admin/jobs/${id}`, data),
  updateEnquiry: (id, data) => api.patch(`/api/savinexa/admin/enquiries/${id}`, data),
  dashboard: () => api.get("/api/savinexa/admin/dashboard"),
  products: (params = {}) => api.get("/api/savinexa/admin/products", { params }),
  createProduct: (data) => api.post("/api/savinexa/admin/products", data),
  updateProduct: (id, data) => api.put(`/api/savinexa/admin/products/${id}`, data),
  deleteProduct: (id) => api.delete(`/api/savinexa/admin/products/${id}`),
  categories: () => api.get("/api/savinexa/admin/categories"),
  createCategory: (data) => api.post("/api/savinexa/admin/categories", data),
  updateCategory: (id, data) => api.put(`/api/savinexa/admin/categories/${id}`, data),
  deleteCategory: (id) => api.delete(`/api/savinexa/admin/categories/${id}`),
  collections: () => api.get("/api/savinexa/admin/collections"),
  createCollection: (data) => api.post("/api/savinexa/admin/collections", data),
  updateCollection: (id, data) => api.put(`/api/savinexa/admin/collections/${id}`, data),
  deleteCollection: (id) => api.delete(`/api/savinexa/admin/collections/${id}`),
  settings: () => api.get("/api/savinexa/settings"),
  saveSettings: (data) => api.put("/api/savinexa/settings", data),
  analytics: () => api.get("/api/savinexa/analytics"),
  banners: () => api.get("/api/savinexa/admin/banners"),
  createBanner: (data) => api.post("/api/savinexa/admin/banners", data),
  updateBanner: (id, data) => api.put(`/api/savinexa/admin/banners/${id}`, data),
  deleteBanner: (id) => api.delete(`/api/savinexa/admin/banners/${id}`),
  pages: () => api.get("/api/savinexa/admin/pages"),
  createPage: (data) => api.post("/api/savinexa/admin/pages", data),
  updatePage: (id, data) => api.put(`/api/savinexa/admin/pages/${id}`, data),
  deletePage: (id) => api.delete(`/api/savinexa/admin/pages/${id}`),
  uploadImage: (data) => api.post("/api/savinexa/admin/media", data, { headers: { "Content-Type": "multipart/form-data" } }),
};

export default api;

export const platformAPI = {
  applications: () => api.get("/api/platform/v1/admin/applications"),
  createApplication: (data) => api.post("/api/platform/v1/admin/applications", data),
  updateApplication: (appId, data) => api.patch(`/api/platform/v1/admin/applications/${appId}`, data),
  keys: (appId) => api.get(`/api/platform/v1/admin/applications/${appId}/keys`),
  createKey: (appId, data) => api.post(`/api/platform/v1/admin/applications/${appId}/keys`, data),
  rotateKey: (appId, id) => api.post(`/api/platform/v1/admin/applications/${appId}/keys/${id}/rotate`),
  revokeKey: (appId, id) => api.delete(`/api/platform/v1/admin/applications/${appId}/keys/${id}`),
};

export const moduleAdminAPI = {
  dashboard: () => api.get("/api/modules/admin"),
  products: () => api.get("/api/modules/admin/products"),
  createProduct: (data) => api.post("/api/modules/admin/products", data),
  updateProduct: (id, data) => api.patch(`/api/modules/admin/products/${encodeURIComponent(id)}`, data),
  assign: (id, data) => api.post(`/api/modules/admin/products/${encodeURIComponent(id)}/assignments`, data),
  updateAssignment: (id, data) => api.patch(`/api/modules/admin/assignments/${encodeURIComponent(id)}`, data),
  submissions: (status) => api.get("/api/modules/admin/submissions", { params: status ? { status } : {} }),
  review: (id, data) => api.patch(`/api/modules/admin/submissions/${encodeURIComponent(id)}/review`, data),
  publish: (id) => api.post(`/api/modules/admin/products/${encodeURIComponent(id)}/publish`, {}),
  unpublish: (id) => api.post(`/api/modules/admin/products/${encodeURIComponent(id)}/unpublish`, {}),
  suspend: (id) => api.post(`/api/modules/admin/products/${encodeURIComponent(id)}/suspend`, {}),
  restore: (id) => api.post(`/api/modules/admin/products/${encodeURIComponent(id)}/restore`, {}),
  archive: (id) => api.post(`/api/modules/admin/products/${encodeURIComponent(id)}/archive`, {}),
  rollback: (id, version) => api.post(`/api/modules/admin/products/${encodeURIComponent(id)}/rollback`, { version }),
  audit: () => api.get("/api/modules/admin/audit"),
};

export const buildHubAdminAPI = {
  overview: () => api.get("/api/buildhub/admin/overview"),
  projects: (params) => api.get("/api/buildhub/admin/projects", { params }),
  createProject: (data) => api.post("/api/buildhub/admin/projects", data, { headers: { "Content-Type": "multipart/form-data" } }),
  updateProject: (id, data) => api.put(`/api/buildhub/admin/projects/${encodeURIComponent(id)}`, data, { headers: { "Content-Type": "multipart/form-data" } }),
  toggleProject: (id) => api.patch(`/api/buildhub/admin/projects/${encodeURIComponent(id)}/toggle`),
  deleteProject: (id) => api.delete(`/api/buildhub/admin/projects/${encodeURIComponent(id)}`),
  orders: (params) => api.get("/api/buildhub/admin/orders", { params }),
  updateOrder: (id, data) => api.patch(`/api/buildhub/admin/orders/${encodeURIComponent(id)}`, data),
  leads: (params) => api.get("/api/buildhub/admin/leads", { params }),
  updateLead: (id, data) => api.patch(`/api/buildhub/admin/leads/${encodeURIComponent(id)}`, data),
  deleteLead: (id) => api.delete(`/api/buildhub/admin/leads/${encodeURIComponent(id)}`),
  settings: () => api.get("/api/buildhub/admin/settings"),
  updateSettings: (data) => api.put("/api/buildhub/admin/settings", data),
  uploadQR: (data) => api.post("/api/buildhub/admin/settings/upload-qr", data, { headers: { "Content-Type": "multipart/form-data" } }),
  uploadPhoto: (data) => api.post("/api/buildhub/admin/settings/upload-photo", data, { headers: { "Content-Type": "multipart/form-data" } }),
};

export const tenantAPI = {
  list: () => api.get("/api/tenants/admin"),
  create: (data) => api.post("/api/tenants/admin", data),
  get: (id) => api.get(`/api/tenants/admin/${id}`),
  update: (id, data) => api.put(`/api/tenants/admin/${id}`, data),
  setSetupCode: (id, code) => api.put(`/api/tenants/admin/${id}/setup-code`, { code }),
  revokeAccess: (id) => api.delete(`/api/tenants/admin/${id}/access`),
  admins: (id) => api.get(`/api/tenants/admin/${id}/admins`),
  updateAdmin: (id, adminId, data) => api.put(`/api/tenants/admin/${id}/admins/${adminId}`, data),
  sharedProducts: () => api.get("/api/tenants/admin/shared-products"),
};

export const checklistAdminAPI = {
  templates: () => api.get("/api/checklists/admin/templates"),
  upload: (file, templateId) => { const body = new FormData(); body.append("workbook", file); if (templateId) body.append("templateId", templateId); return api.post("/api/checklists/admin/templates/upload", body, { headers: { "Content-Type": "multipart/form-data" } }); },
  update: (id, data) => api.patch(`/api/checklists/admin/templates/${encodeURIComponent(id)}`, data),
  activate: (id) => api.patch(`/api/checklists/admin/templates/${encodeURIComponent(id)}/activate`),
  deactivate: (id) => api.patch(`/api/checklists/admin/templates/${encodeURIComponent(id)}/deactivate`),
};

export const livingsAIAdminAPI = {
  chat: (data) => api.post("/api/livings-ai/chat", data),
  knowledge: () => api.get("/api/livings-ai/admin/knowledge"),
  createKnowledge: (data) => api.post("/api/livings-ai/admin/knowledge", data),
  updateKnowledge: (id, data) => api.patch(`/api/livings-ai/admin/knowledge/${encodeURIComponent(id)}`, data),
  deleteKnowledge: (id) => api.delete(`/api/livings-ai/admin/knowledge/${encodeURIComponent(id)}`),
  config: () => api.get("/api/livings-ai/admin/config"),
  saveConfig: (data) => api.put("/api/livings-ai/admin/config", data),
  testModel: (data) => api.post("/api/livings-ai/admin/models/test", data),
  agents: () => api.get("/api/livings-ai/admin/agents"),
  tools: () => api.get("/api/livings-ai/admin/tools"),
  createAgent: (data) => api.post("/api/livings-ai/admin/agents", data),
  updateAgent: (id, data) => api.patch(`/api/livings-ai/admin/agents/${encodeURIComponent(id)}`, data),
  deleteAgent: (id) => api.delete(`/api/livings-ai/admin/agents/${encodeURIComponent(id)}`),
  automations: () => api.get("/api/livings-ai/admin/automations"),
  createAutomation: (data) => api.post("/api/livings-ai/admin/automations", data),
  updateAutomation: (id, data) => api.patch(`/api/livings-ai/admin/automations/${encodeURIComponent(id)}`, data),
  deleteAutomation: (id) => api.delete(`/api/livings-ai/admin/automations/${encodeURIComponent(id)}`),
  simulateAutomation: (id, leadId) => api.post(`/api/livings-ai/admin/automations/${encodeURIComponent(id)}/simulate`, { leadId }),
  runAutomation: (id, leadId) => api.post(`/api/livings-ai/admin/automations/${encodeURIComponent(id)}/run`, { leadId }),
  intelligence: () => api.get("/api/livings-ai/admin/intelligence/lead-scoring"),
};

export const siteInformationAPI = {
  overview: () => api.get("/api/site-information/admin/overview"),
  index: (force = false) => api.post("/api/site-information/admin/index", { force }),
  search: (q, category) => api.get("/api/site-information/admin/search", { params: { q, category } }),
  file: (path) => api.get("/api/site-information/admin/file", { params: { path } }),
  ask: (question) => api.post("/api/site-information/admin/assistant", { question }),
  applyProposal: (data) => api.post("/api/site-information/admin/apply-proposal", { ...data, approved: true }),
};

export const arcadeAdminAPI = {
  getFightGame: () => api.get("/api/arcade/admin/sl-knockout"),
  saveFightGame: (data) => api.put("/api/arcade/admin/sl-knockout", data),
  uploadFightAudio: (event, file) => { const data = new FormData(); data.append("audio", file); return api.post(`/api/arcade/admin/sl-knockout/audio/${encodeURIComponent(event)}`, data, { headers: { "Content-Type": "multipart/form-data" } }); },
  removeFightAudio: (event) => api.delete(`/api/arcade/admin/sl-knockout/audio/${encodeURIComponent(event)}`),
  getModiDash: () => api.get("/api/arcade/admin/modi-dash"),
  saveModiDash: (data) => api.put("/api/arcade/admin/modi-dash", data),
  uploadModiDashAudio: (event, file) => { const data = new FormData(); data.append("audio", file); return api.post(`/api/arcade/admin/modi-dash/audio/${encodeURIComponent(event)}`, data, { headers: { "Content-Type": "multipart/form-data" } }); },
  removeModiDashAudio: (event) => api.delete(`/api/arcade/admin/modi-dash/audio/${encodeURIComponent(event)}`),
};

export const archanaPortfolioAPI = {
  get: () => api.get("/api/archana-portfolio/admin"),
  save: (draft) => api.put("/api/archana-portfolio/admin", draft),
  publish: () => api.post("/api/archana-portfolio/admin/publish"),
  enquiry: (id, status) => api.patch(`/api/archana-portfolio/admin/enquiries/${id}`, { status }),
};

export const intelligenceAPI = {
  workspaces: () => api.get("/api/intelligence/workspaces"),
  createWorkspace: (data) => api.post("/api/intelligence/workspaces", data),
  getWorkspace: (id) => api.get(`/api/intelligence/workspaces/${encodeURIComponent(id)}`),
  updateWorkspace: (id, data) => api.patch(`/api/intelligence/workspaces/${encodeURIComponent(id)}`, data),
  deleteWorkspace: (id) => api.delete(`/api/intelligence/workspaces/${encodeURIComponent(id)}`),
  addMarker: (id, data) => api.post(`/api/intelligence/workspaces/${encodeURIComponent(id)}/markers`, data),
  deleteMarker: (id, markerId) => api.delete(`/api/intelligence/workspaces/${encodeURIComponent(id)}/markers/${encodeURIComponent(markerId)}`),
};
