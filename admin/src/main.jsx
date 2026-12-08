import { StrictMode } from "react";
import { createRoot }  from "react-dom/client";
import { Toaster }     from "react-hot-toast";
import App             from "./App.jsx";
import "./index.css";

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <App />
    <Toaster position="top-right" toastOptions={{
      duration: 3000,
      style: { fontFamily:"'Inter',sans-serif", fontSize:"13px", background:"rgba(18,31,51,.94)", color:"#eef8ff", border:"1px solid rgba(110,203,225,.38)", borderRadius:"12px", boxShadow:"0 14px 38px rgba(13,25,42,.24)", backdropFilter:"blur(16px)" },
      success: { iconTheme: { primary:"#61d4c0", secondary:"#102138" } },
      error:   { iconTheme: { primary:"#ef4444", secondary:"#fff" } },
    }}/>
  </StrictMode>
);
