import {
  createContext,
  useContext,
  useEffect,
  useState,
  type PropsWithChildren,
} from "react";
import { AppState } from "react-native";
import type { Session } from "@supabase/supabase-js";
import { online, supabase } from "@/lib/supabase";
interface AuthValue {
  session: Session | null;
  loading: boolean;
  error: string;
  retry: () => void;
}
const AuthContext = createContext<AuthValue>({
  session: null,
  loading: true,
  error: "",
  retry: () => {},
});
export function AuthProvider({ children }: PropsWithChildren) {
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(online);
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    if (!supabase) return;
    let active = true;
    setLoading(true);
    setError("");
    const { data } = supabase.auth.onAuthStateChange((_event, s) => {
      if (active) {
        setSession(s);
        setLoading(false);
      }
    });
    supabase.auth
      .getSession()
      .then(({ data, error }) => {
        if (!active) return;
        if (error)
          setError("Não foi possível recuperar a sessão. Tente novamente.");
        setSession(data.session);
        setLoading(false);
      })
      .catch(() => {
        if (active) {
          setError("Não foi possível recuperar a sessão.");
          setLoading(false);
        }
      });
    const refresh = (state: string) => {
      if (state === "active") supabase!.auth.startAutoRefresh();
      else supabase!.auth.stopAutoRefresh();
    };
    refresh(AppState.currentState);
    const listener = AppState.addEventListener("change", refresh);
    return () => {
      active = false;
      data.subscription.unsubscribe();
      listener.remove();
      supabase!.auth.stopAutoRefresh();
    };
  }, [attempt]);
  return (
    <AuthContext.Provider
      value={{ session, loading, error, retry: () => setAttempt((a) => a + 1) }}
    >
      {children}
    </AuthContext.Provider>
  );
}
export const useAuth = () => useContext(AuthContext);
