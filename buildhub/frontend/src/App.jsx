import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { SettingsProvider } from "./context/SettingsContext.jsx";

import Layout         from "./components/layout/Layout.jsx";
import Home           from "./components/pages/Home.jsx";
import Students       from "./components/pages/Students.jsx";
import ProjectDetail  from "./components/pages/ProjectDetail.jsx";
import Services       from "./components/pages/Services.jsx";
import Contact        from "./components/pages/Contact.jsx";

export default function App() {
  return (
    <BrowserRouter>
      <SettingsProvider>
        <Routes>
          <Route element={<Layout />}>
            <Route index                   element={<Home />}          />
            <Route path="students"         element={<Students />}      />
            <Route path="students/:slug"   element={<ProjectDetail />} />
            <Route path="services"         element={<Services />}      />
            <Route path="contact"          element={<Contact />}       />
            <Route path="*"                element={<Navigate to="/" replace/>}/>
          </Route>
        </Routes>
      </SettingsProvider>
    </BrowserRouter>
  );
}
