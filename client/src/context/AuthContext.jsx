import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { fetchMe, loginUser, registerUser } from '../api/authApi';
import { setUnauthorizedHandler, tokenStore } from '../api/client';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(Boolean(tokenStore.get())); // checking saved token

  const logout = useCallback(() => {
    tokenStore.clear();
    setUser(null);
  }, []);

  // On first load, restore the session from the saved token
  useEffect(() => {
    setUnauthorizedHandler(logout);
    if (!tokenStore.get()) return;
    fetchMe()
      .then(setUser)
      .catch(() => tokenStore.clear())
      .finally(() => setLoading(false));
  }, [logout]);

  const saveSession = ({ token, user: loggedInUser }) => {
    tokenStore.set(token);
    setUser(loggedInUser);
    return loggedInUser;
  };

  const login = async (email, password) => saveSession(await loginUser({ email, password }));
  const register = async (name, email, password) =>
    saveSession(await registerUser({ name, email, password }));

  const value = useMemo(
    () => ({ user, loading, login, register, logout }),
    [user, loading, logout]
  );
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export const useAuth = () => useContext(AuthContext);
