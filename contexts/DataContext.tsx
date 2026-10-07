import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type PropsWithChildren,
} from "react";
import { AppState } from "react-native";
import { useAuth } from "./AuthContext";
import { online } from "@/lib/supabase";
import type { Cliente, Pedido } from "@/types/models";
import * as repository from "@/services/repository";
import type { Photo } from "@/services/images";
import { errorMessage } from "@/utils/format";
interface DataValue {
  clientes: Cliente[];
  pedidos: Pedido[];
  loading: boolean;
  error: string;
  busy: boolean;
  refresh: () => Promise<void>;
  saveCliente: (c: Cliente) => Promise<void>;
  deleteCliente: (id: string) => Promise<void>;
  savePedido: (
    p: Pedido,
    photo?: Photo | null,
    remove?: boolean,
  ) => Promise<string | null>;
  deletePedido: (p: Pedido) => Promise<string | null>;
}
const Context = createContext<DataValue | null>(null);
export function DataProvider({ children }: PropsWithChildren) {
  const { session } = useAuth();
  const owner = session?.user.id;
  const [state, setState] = useState<{
    owner?: string;
    clientes: Cliente[];
    pedidos: Pedido[];
  }>({ clientes: [], pedidos: [] });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const generation = useRef(0);
  const lock = useRef(false);
  const refresh = useCallback(async () => {
    const version = ++generation.current;
    if (online && !owner) {
      setState({ clientes: [], pedidos: [] });
      setLoading(false);
      return;
    }
    setLoading(true);
    setError("");
    try {
      const data = await repository.loadData(owner);
      if (version === generation.current) setState({ ...data, owner });
    } catch (e) {
      if (version === generation.current) setError(errorMessage(e));
    } finally {
      if (version === generation.current) setLoading(false);
    }
  }, [owner]);
  useEffect(() => {
    setState({ owner, clientes: [], pedidos: [] });
    void refresh();
    return () => {
      generation.current++;
    };
  }, [owner, refresh]);
  useEffect(() => {
    const sub = AppState.addEventListener("change", (s) => {
      if (s === "active") void refresh();
    });
    return () => sub.remove();
  }, [refresh]);
  async function mutate<T>(fn: () => Promise<T>) {
    if (lock.current) throw new Error("Aguarde a operação atual terminar.");
    lock.current = true;
    setBusy(true);
    try {
      const result = await fn();
      await refresh();
      return result;
    } finally {
      lock.current = false;
      setBusy(false);
    }
  }
  const data = state.owner === owner ? state : { clientes: [], pedidos: [] };
  return (
    <Context.Provider
      value={{
        ...data,
        loading,
        error,
        busy,
        refresh,
        saveCliente: (c) => mutate(() => repository.saveCliente(c, owner)),
        deleteCliente: (id) =>
          mutate(() => repository.deleteCliente(id, owner)),
        savePedido: (p, photo, remove) =>
          mutate(() => repository.savePedido(p, owner, photo, remove)),
        deletePedido: (p) => mutate(() => repository.deletePedido(p, owner)),
      }}
    >
      {children}
    </Context.Provider>
  );
}
export function useData() {
  const value = useContext(Context);
  if (!value) throw new Error("DataProvider ausente.");
  return value;
}
