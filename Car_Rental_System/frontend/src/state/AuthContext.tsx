import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { login as loginRequest, register as registerRequest, setAccessToken } from "../services/api";

export interface SessionUser {
  email: string;
  role: "user" | "admin";
}

interface AuthContextValue {
  user: SessionUser | null;
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (name: string, email: string, password: string) => Promise<void>;
  signOut: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

function readSession(): SessionUser | null {
  const email = localStorage.getItem("smartdrive_email");
  const role = localStorage.getItem("smartdrive_role");
  const token = localStorage.getItem("smartdrive_token");
  if (!email || !token || (role !== "admin" && role !== "user")) return null;
  return { email, role };
}

function roleFromToken(token: string): "user" | "admin" {
  try {
    const payload = token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/");
    const claims = JSON.parse(atob(payload)) as { role?: string };
    return claims.role === "admin" ? "admin" : "user";
  } catch {
    return "user";
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<SessionUser | null>(readSession);

  const signIn = useCallback(async (email: string, password: string) => {
    const result = await loginRequest(email, password);
    const role = roleFromToken(result.access_token);
    localStorage.setItem("smartdrive_token", result.access_token);
    localStorage.setItem("smartdrive_email", email);
    localStorage.setItem("smartdrive_role", role);
    setAccessToken(result.access_token);
    setUser({ email, role });
  }, []);

  const signUp = useCallback(async (name: string, email: string, password: string) => {
    await registerRequest(name, email, password);
    await signIn(email, password);
  }, [signIn]);

  const signOut = useCallback(() => {
    localStorage.removeItem("smartdrive_token");
    localStorage.removeItem("smartdrive_email");
    localStorage.removeItem("smartdrive_role");
    setAccessToken(null);
    setUser(null);
  }, []);

  const value = useMemo(
    () => ({ user, signIn, signUp, signOut }),
    [user, signIn, signUp, signOut],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const value = useContext(AuthContext);
  if (!value) throw new Error("useAuth must be used within AuthProvider");
  return value;
}
