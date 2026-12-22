import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { Toaster } from "react-hot-toast";
import App from "./App.jsx";
import "./index.css";

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <App />
    <Toaster position="top-right" toastOptions={{
      duration: 3500,
      style: { fontFamily:"'Inter',sans-serif", fontSize:"13px", background:"#0f0a1f", color:"#fafafa", borderRadius:"10px" },
      success: { iconTheme: { primary:"#10b981", secondary:"#fff" } },
      error:   { iconTheme: { primary:"#ef4444", secondary:"#fff" } },
    }}/>
  </StrictMode>
);
