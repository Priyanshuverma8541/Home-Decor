// // import { createContext, useContext, useState, useCallback } from "react";
// // import { authAPI } from "../services/api.js";
// // import toast from "react-hot-toast";

// // const Ctx = createContext(null);
// // export const useAuth = () => { const c = useContext(Ctx); if (!c) throw new Error("useAuth outside provider"); return c; };

// // export function AuthProvider({ children }) {
// //   const [user,    setUser]    = useState(() => { try { return JSON.parse(localStorage.getItem("sl_user")) || null; } catch { return null; } });
// //   const [token,   setToken]   = useState(() => localStorage.getItem("sl_token") || "");
// //   const [loading, setLoading] = useState(false);
// //   const isAuthenticated = Boolean(token && user);

// //   const login = useCallback(async (identifier, password) => {
// //     setLoading(true);
// //     try {
// //       const { data } = await authAPI.login({ identifier, password });
// //       localStorage.setItem("sl_token", data.token);
// //       localStorage.setItem("sl_user",  JSON.stringify(data.user));
// //       setToken(data.token); setUser(data.user);
// //       toast.success(`Welcome back, ${data.user.fullName.split(" ")[0]}!`);
// //       return { success: true };
// //     } catch (err) {
// //       const msg = err.response?.data?.message || "Login failed";
// //       toast.error(msg);
// //       return { success: false, message: msg };
// //     } finally { setLoading(false); }
// //   }, []);

// //   const register = useCallback(async (body) => {
// //     setLoading(true);
// //     try {
// //       const { data } = await authAPI.register(body);
// //       localStorage.setItem("sl_token", data.token);
// //       localStorage.setItem("sl_user",  JSON.stringify(data.user));
// //       setToken(data.token); setUser(data.user);
// //       toast.success("Account created! Welcome to Savitri Livings.");
// //       return { success: true };
// //     } catch (err) {
// //       const msg = err.response?.data?.message || "Registration failed";
// //       toast.error(msg);
// //       return { success: false, message: msg };
// //     } finally { setLoading(false); }
// //   }, []);

// //   const logout = useCallback(() => {
// //   const user = JSON.parse(
// //     localStorage.getItem("sl_user")
// //   );

// //   if (user?._id) {
// //     localStorage.removeItem(`sl_cart_${user._id}`);
// //   }

// //   localStorage.removeItem("sl_token");
// //   localStorage.removeItem("sl_user");

// //   setToken("");
// //   setUser(null);

// //   toast.success("Logged out");

// //   window.dispatchEvent(new Event("storage"));
// // }, []);

// //   return (
// //     <Ctx.Provider value={{ user, token, isAuthenticated, loading, login, register, logout }}>
// //       {children}
// //     </Ctx.Provider>
// //   );
// // }


// import { createContext, useContext, useState, useCallback } from "react";
// import { authAPI } from "../services/api.js";
// import toast from "react-hot-toast";

// const Ctx = createContext(null);
// export const useAuth = () => { const c = useContext(Ctx); if (!c) throw new Error("useAuth outside provider"); return c; };

// export function AuthProvider({ children }) {
//   const [user,    setUser]    = useState(() => { try { return JSON.parse(localStorage.getItem("sl_user")) || null; } catch { return null; } });
//   const [token,   setToken]   = useState(() => localStorage.getItem("sl_token") || "");
//   const [loading, setLoading] = useState(false);
//   const isAuthenticated = Boolean(token && user);

//   const login = useCallback(async (identifier, password) => {
//     setLoading(true);
//     try {
//       const { data } = await authAPI.login({ identifier, password });
//       localStorage.setItem("sl_token", data.token);
//       localStorage.setItem("sl_user",  JSON.stringify(data.user));
//       setToken(data.token); setUser(data.user);
//       window.dispatchEvent(new Event("storage")); // sync CartContext in same tab
//       toast.success(`Welcome back, ${data.user.fullName.split(" ")[0]}!`);
//       return { success: true };
//     } catch (err) {
//       const msg = err.response?.data?.message || "Login failed";
//       toast.error(msg);
//       return { success: false, message: msg };
//     } finally { setLoading(false); }
//   }, []);

//   const register = useCallback(async (body) => {
//     setLoading(true);
//     try {
//       const { data } = await authAPI.register(body);
//       localStorage.setItem("sl_token", data.token);
//       localStorage.setItem("sl_user",  JSON.stringify(data.user));
//       setToken(data.token); setUser(data.user);
//       window.dispatchEvent(new Event("storage")); // sync CartContext in same tab
//       toast.success("Account created! Welcome to Savitri Livings.");
//       return { success: true };
//     } catch (err) {
//       const msg = err.response?.data?.message || "Registration failed";
//       toast.error(msg);
//       return { success: false, message: msg };
//     } finally { setLoading(false); }
//   }, []);

//   const logout = useCallback(() => {
//   const user = JSON.parse(
//     localStorage.getItem("sl_user")
//   );

//   if (user?._id) {
//     localStorage.removeItem(`sl_cart_${user._id}`);
//   }

//   localStorage.removeItem("sl_token");
//   localStorage.removeItem("sl_user");

//   setToken("");
//   setUser(null);

//   toast.success("Logged out");

//   window.dispatchEvent(new Event("storage"));
// }, []);

//   return (
//     <Ctx.Provider value={{ user, token, isAuthenticated, loading, login, register, logout }}>
//       {children}
//     </Ctx.Provider>
//   );
// }


import { createContext, useContext, useState, useCallback } from "react";
import { authAPI } from "../services/api.js";
import toast from "react-hot-toast";

const Ctx = createContext(null);
export const useAuth = () => { const c = useContext(Ctx); if (!c) throw new Error("useAuth outside provider"); return c; };

export function AuthProvider({ children }) {
  const [user,    setUser]    = useState(() => { try { return JSON.parse(localStorage.getItem("sl_user")) || null; } catch { return null; } });
  const [token,   setToken]   = useState(() => localStorage.getItem("sl_token") || "");
  const [loading, setLoading] = useState(false);
  const isAuthenticated = Boolean(token && user);

  const login = useCallback(async (identifier, password) => {
    setLoading(true);
    try {
      const { data } = await authAPI.login({ identifier, password });
      localStorage.setItem("sl_token", data.token);
      localStorage.setItem("sl_user",  JSON.stringify(data.user));
      setToken(data.token); setUser(data.user);
      window.dispatchEvent(new Event("storage")); // sync CartContext in same tab
      toast.success(`Welcome back, ${data.user.fullName.split(" ")[0]}!`);
      return { success: true };
    } catch (err) {
      const msg = err.response?.data?.message || "Login failed";
      toast.error(msg);
      return { success: false, message: msg };
    } finally { setLoading(false); }
  }, []);

  const register = useCallback(async (body) => {
    setLoading(true);
    try {
      const { data } = await authAPI.register(body);
      localStorage.setItem("sl_token", data.token);
      localStorage.setItem("sl_user",  JSON.stringify(data.user));
      setToken(data.token); setUser(data.user);
      window.dispatchEvent(new Event("storage")); // sync CartContext in same tab
      toast.success("Account created! Welcome to Savitri Livings.");
      return { success: true };
    } catch (err) {
      const msg = err.response?.data?.message || "Registration failed";
      toast.error(msg);
      return { success: false, message: msg };
    } finally { setLoading(false); }
  }, []);

  const logout = useCallback(() => {
  // Do NOT remove the user's cart — preserve it so items are restored on next login

  localStorage.removeItem("sl_token");
  localStorage.removeItem("sl_user");

  setToken("");
  setUser(null);

  toast.success("Logged out");

  window.dispatchEvent(new Event("storage"));
}, []);

  // Used when an account gains marketplace-seller capabilities without a new login.
  const refreshUser = useCallback(async () => {
    const { data } = await authAPI.me();
    const nextUser = data.user;
    localStorage.setItem("sl_user", JSON.stringify(nextUser));
    setUser(nextUser);
    return nextUser;
  }, []);
  const updateProfile = useCallback(async (profile) => {
    const { data } = await authAPI.updateProfile(profile);
    localStorage.setItem("sl_user", JSON.stringify(data.user));
    setUser(data.user);
    return data.user;
  }, []);

  return (
    <Ctx.Provider value={{ user, token, isAuthenticated, loading, login, register, logout, refreshUser, updateProfile }}>
      {children}
    </Ctx.Provider>
  );
}
