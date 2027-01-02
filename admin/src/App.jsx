import { lazy, Suspense } from "react";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { AuthProvider } from "./context/AuthContext.jsx";
import { BusinessAuthProvider, BusinessProtectedRoute } from "./context/BusinessAuthContext.jsx";
import { Layout, ProtectedRoute } from "./components/layout/Layout.jsx";
import { PageLoader } from "./components/ui/index.jsx";

const AliaOperationsAdmin = lazy(() => import("./components/pages/AliaOperationsAdmin.jsx"));
const BusinessCRMAdmin = lazy(() => import("./components/pages/BusinessCRMAdmin.jsx"));
const Login = lazy(() => import("./components/pages/Login.jsx"));
const DeveloperAccess = lazy(() => import("./components/pages/DeveloperAccess.jsx"));
const BusinessDashboard = lazy(() => import("./components/pages/BusinessDashboard.jsx"));
const BusinessSetup = lazy(() => import("./components/pages/BusinessSetup.jsx"));
const Dashboard = lazy(() => import("./components/pages/Dashboard.jsx"));
const Orders = lazy(() => import("./components/pages/Orders.jsx"));
const Products = lazy(() => import("./components/pages/Products.jsx"));
const ShopCommerceAdmin = lazy(() => import("./components/pages/ShopCommerceAdmin.jsx"));
const CRM = lazy(() => import("./components/pages/CRM.jsx"));
const Settings = lazy(() => import("./components/pages/Settings.jsx"));
const Partners = lazy(() => import("./components/pages/OtherPages.jsx").then((module) => ({ default: module.Partners })));
const Campaigns = lazy(() => import("./components/pages/OtherPages.jsx").then((module) => ({ default: module.Campaigns })));
const Analytics = lazy(() => import("./components/pages/Analytics.jsx"));
const Marketplace = lazy(() => import("./components/pages/Marketplace.jsx"));
const Marketing = lazy(() => import("./components/pages/Marketing.jsx"));
const BusinessOpportunities = lazy(() => import("./components/pages/BusinessOpportunities.jsx"));
const PushNotifications = lazy(() => import("./components/pages/PushNotifications.jsx"));
const PrivacyDataCenter = lazy(() => import("./components/pages/PrivacyDataCenter.jsx"));
const Pages = lazy(() => import("./components/pages/Pages.jsx"));
const Savinexa = lazy(() => import("./components/pages/Savinexa.jsx"));
const Audience = lazy(() => import("./components/pages/Audience.jsx"));
const UsersData = lazy(() => import("./components/pages/UsersData.jsx"));
const PlatformApps = lazy(() => import("./components/pages/PlatformApps.jsx"));
const ModuleManagement = lazy(() => import("./components/pages/ModuleManagement.jsx"));
const BuildHubManagement = lazy(() => import("./components/pages/BuildHubManagement.jsx"));
const SavinexaWebsite = lazy(() => import("./components/savinexa/SavinexaWebsite.jsx"));
const ClientStores = lazy(() => import("./components/pages/ClientStores.jsx"));
const ChecklistTemplates = lazy(() => import("./components/pages/ChecklistTemplates.jsx"));
const LivingsAIKnowledge = lazy(() => import("./components/pages/LivingsAIKnowledge.jsx"));
const GrowthLivings = lazy(() => import("./components/pages/GrowthLivings.jsx"));
const ExplorerAdmin = lazy(() => import("./components/pages/ExplorerAdmin.jsx"));
const ExplorerHRCRM = lazy(() => import("./components/pages/ExplorerHRCRM.jsx"));
const CareerGrowthAdmin = lazy(() => import("./components/pages/CareerGrowthAdmin.jsx"));
const SkillUpEarnAdmin = lazy(() => import("./components/pages/SkillUpEarnAdmin.jsx"));
const ArcadeStudio = lazy(() => import("./components/pages/ArcadeStudio.jsx"));
const ModiDashStudio = lazy(() => import("./components/pages/ModiDashStudio.jsx"));
const SiteExperience = lazy(() => import("./components/pages/SiteExperience.jsx"));
const SitePagesStudio = lazy(() => import("./components/pages/SitePagesStudio.jsx"));
const SiteStudio = lazy(() => import("./components/pages/SiteStudio.jsx"));
const LivingsAIStudio = lazy(() => import("./components/pages/LivingsAIStudio.jsx"));
const DevelopmentDesk = lazy(() => import("./components/pages/DevelopmentDesk.jsx"));
const IntelligenceMap = lazy(() => import("./components/pages/IntelligenceMap.jsx"));
const ArchanaPortfolioAdmin = lazy(() => import("./components/pages/ArchanaPortfolioAdmin.jsx"));

export default function App() {
  return <BrowserRouter><AuthProvider><BusinessAuthProvider><Suspense fallback={<PageLoader />}><Routes>
    <Route path="/login" element={<Login />} />
    <Route path="/business" element={<BusinessProtectedRoute><BusinessDashboard /></BusinessProtectedRoute>} />
    <Route path="/business/setup" element={<BusinessSetup />} />
    <Route element={<ProtectedRoute><Layout /></ProtectedRoute>}>
      <Route path="business-crm" element={<BusinessCRMAdmin />} />
      <Route path="intelligence" element={<IntelligenceMap />} />
      <Route index element={<Dashboard />} /><Route path="team-access" element={<DeveloperAccess />} /><Route path="development-desk" element={<DevelopmentDesk />} /><Route path="agent" element={<LivingsAIStudio />} /><Route path="alia-operations" element={<AliaOperationsAdmin />} /><Route path="archana-portfolio" element={<ArchanaPortfolioAdmin />} /><Route path="site-studio" element={<SiteStudio />} /><Route path="site-experience" element={<SiteStudio />} /><Route path="site-pages" element={<SiteStudio />} /><Route path="explorer" element={<ExplorerAdmin />} /><Route path="explorer/hr-crm" element={<ExplorerHRCRM />} /><Route path="career-growth" element={<CareerGrowthAdmin />} /><Route path="skillup-earn" element={<SkillUpEarnAdmin />} /><Route path="arcade" element={<ArcadeStudio />} /><Route path="arcade/modi-dash" element={<ModiDashStudio />} /><Route path="orders" element={<Orders />} /><Route path="products" element={<Products />} /><Route path="shops" element={<ShopCommerceAdmin />} /><Route path="users-data" element={<UsersData />} /><Route path="crm" element={<CRM />} /><Route path="audience" element={<Audience />} /><Route path="partners" element={<Partners />} /><Route path="campaigns" element={<Campaigns />} /><Route path="analytics" element={<Analytics />} /><Route path="marketplace" element={<Marketplace />} /><Route path="marketing" element={<Marketing />} /><Route path="business-opportunities" element={<BusinessOpportunities />} /><Route path="push-notifications" element={<PushNotifications />} /><Route path="platform" element={<PlatformApps />} /><Route path="modules" element={<ModuleManagement />} /><Route path="buildhub" element={<BuildHubManagement />} /><Route path="client-stores" element={<ClientStores />} /><Route path="privacy" element={<PrivacyDataCenter />} /><Route path="pages" element={<Pages />} /><Route path="savinexa" element={<Savinexa />} /><Route path="savinexa/website" element={<SavinexaWebsite />} /><Route path="growth-livings" element={<GrowthLivings />} /><Route path="developer-zone/checklists" element={<ChecklistTemplates />} /><Route path="livings-ai" element={<LivingsAIKnowledge />} /><Route path="settings" element={<Settings />} />
    </Route>
  </Routes></Suspense></BusinessAuthProvider></AuthProvider></BrowserRouter>;
}
