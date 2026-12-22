
import {
  BrowserRouter as Router,
  Routes,
  Route,
  Navigate,
} from "react-router-dom";
import { useState, createContext, useContext, useEffect } from "react";
import axios from "axios";

/* =======================
   IMPORT COMPONENTS
======================= */
import FAQs from "./components/FAQs";
import Home from "./components/Home";
import About from "./components/About";
import Error from "./components/Error";
import Login from "./components/Login";
import Product from "./components/Product";
import Registration from "./components/Registration";
import Dashboard from "./components/Dashboard";
import Profile from "./components/Profile";
import Order from "./components/Order";
import Cart from "./components/Cart";
import Contact from "./components/Contact";
import Services from "./components/Services";
import Legal from "./components/Legal";
import Decor from "./components/Decor";

import DefaultLayout from "./components/defaultLayout/defaultLayout";
import CartProvider from "./components/CartProvider";
import ScrollToHashElement from "./components/ScrollToHashElement";

/* =======================
   CONFIG
======================= */
const API =
  import.meta.env.VITE_API_URL ||
  "https://savitri-jewellers-backend-h6vb.onrender.com";

/* =======================
   AUTH CONTEXT
======================= */
const AuthContext = createContext();
export const useAuth = () => useContext(AuthContext);

/* =======================
   AUTH PROVIDER
======================= */
const AuthProvider = ({ children }) => {
  const [token, setToken] = useState(
    () => localStorage.getItem("token") || ""
  );

  const [user, setUser] = useState(() => {
    try {
      const stored = localStorage.getItem("user");
      return stored ? JSON.parse(stored) : null;
    } catch {
      return null;
    }
  });

  const isAuthenticated = Boolean(token);

  /* 🔁 Restore login on refresh */
  useEffect(() => {
    const storedToken = localStorage.getItem("token");
    const storedUser = localStorage.getItem("user");

    if (storedToken && storedUser) {
      try {
        setToken(storedToken);
        setUser(JSON.parse(storedUser));

        // ✅ attach token globally
        axios.defaults.headers.common[
          "Authorization"
        ] = `Bearer ${storedToken}`;
      } catch {
        logout();
      }
    }
  }, []);

  /* ✅ LOGIN (FIXED) */
  const login = async (identifier, password) => {
    try {
      const res = await axios.post(`${API}/api/users/login`, {
        identifier,
        password,
      });

      // ✅ store data
      localStorage.setItem("token", res.data.token);
      localStorage.setItem("user", JSON.stringify(res.data.user));
      localStorage.setItem("userId", res.data.user.id);

      // ✅ attach token to axios
      axios.defaults.headers.common[
        "Authorization"
      ] = `Bearer ${res.data.token}`;

      // ✅ update state
      setToken(res.data.token);
      setUser(res.data.user);

      return { success: true };
    } catch (error) {
      console.error("LOGIN ERROR:", error);

      return {
        success: false,
        message: error.response?.data?.message || "Login failed",
      };
    }
  };

  /* ✅ LOGOUT */
  const logout = () => {
    setUser(null);
    setToken("");

    localStorage.removeItem("token");
    localStorage.removeItem("user");
    localStorage.removeItem("userId");

    delete axios.defaults.headers.common["Authorization"];
  };

  return (
    <AuthContext.Provider
      value={{
        token,
        user,
        isAuthenticated,
        login,
        logout,
        setUser,
        setToken,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

/* =======================
   PROTECTED ROUTE
======================= */
const ProtectedRoute = ({ children }) => {
  const { isAuthenticated } = useAuth();

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  return children;
};

/* =======================
   APP ROUTES
======================= */
const App = () => {
  return (
    <AuthProvider>
      <CartProvider>
        <Router>
          <ScrollToHashElement />

          <Routes>
            {/* ---------- PUBLIC ROUTES ---------- */}
            <Route element={<DefaultLayout />}>
              <Route path="/" element={<Home />} />
              <Route path="/about" element={<About />} />
              <Route path="/product" element={<Product />} />
              <Route path="/contact" element={<Contact />} />
              <Route path="/services" element={<Services />} />
              <Route path="/decor" element={<Decor />} />
              <Route path="/login" element={<Login />} />
              <Route path="/registration" element={<Registration />} />
              <Route path="/faqs" element={<FAQs />} />
              <Route path="/legal" element={<Legal />} />
              <Route path="*" element={<Error />} />
            </Route>

            {/* ---------- PROTECTED DASHBOARD ---------- */}
            <Route
              path="/dashboard"
              element={
                <ProtectedRoute>
                  <Dashboard />
                </ProtectedRoute>
              }
            >
              <Route path="products" element={<Product />} />
              <Route path="cart" element={<Cart />} />
              <Route path="orders" element={<Order />} />
              <Route path="profile" element={<Profile />} />
              <Route path="faqs" element={<FAQs />} />
            </Route>
          </Routes>
        </Router>
      </CartProvider>
    </AuthProvider>
  );
};

export default App;
