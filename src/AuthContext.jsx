import { useEffect, useState } from "react";
import {
  getCurrentUser,
  registerAccount,
  signIn,
  signOut,
} from "./api/auth.js";
import { AuthContext } from "./auth-context.js";

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [sessionError, setSessionError] = useState("");

  useEffect(() => {
    let active = true;

    getCurrentUser()
      .then(({ user: currentUser }) => {
        if (active) setUser(currentUser);
      })
      .catch((error) => {
        if (active && error.status !== 401) setSessionError(error.message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const register = async (credentials) => {
    const result = await registerAccount(credentials);
    setUser(result.user);
    setSessionError("");
    return result.user;
  };

  const login = async (credentials) => {
    const result = await signIn(credentials);
    setUser(result.user);
    setSessionError("");
    return result.user;
  };

  const logout = async () => {
    try {
      await signOut();
    } finally {
      setUser(null);
    }
  };

  return (
    <AuthContext.Provider value={{ user, loading, sessionError, register, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}
