import { useEffect, useRef, useState } from "react";
import { Text, View } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { randomUUID } from "expo-crypto";
import { useData } from "@/contexts/DataContext";
import {
  Button,
  confirmDelete,
  DataState,
  Empty,
  Field,
  Screen,
  ui,
} from "@/components/app-ui";
import { OrderCard } from "@/components/order-card";
import { errorMessage, money } from "@/utils/format";
export default function Cliente() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const data = useData();
  const router = useRouter();
  const c = data.clientes.find((c) => c.id === id);
  const [edit, setEdit] = useState(!id);
  const [nome, setNome] = useState("");
  const [telefone, setTelefone] = useState("");
  const [instagram, setInstagram] = useState("");
  const [notes, setNotes] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const loaded = useRef(false);
  const newId = useRef(randomUUID());
  useEffect(() => {
    if (c && !loaded.current) {
      loaded.current = true;
      setNome(c.nome);
      setTelefone(c.telefone);
      setInstagram(c.instagram);
      setNotes(c.observacoes);
    }
  }, [c]);
  const orders = data.pedidos
    .filter((p) => p.cliente_id === id)
    .sort((a, b) => b.created_at.localeCompare(a.created_at));
  async function save() {
    if (busy) return;
    setBusy(true);
    setMessage("");
    try {
      if (!nome.trim()) throw new Error("Informe o nome do cliente.");
      await data.saveCliente({
        ...c,
        id: c?.id || newId.current,
        nome: nome.trim(),
        telefone: telefone.trim(),
        instagram: instagram.trim(),
        observacoes: notes.trim(),
        created_at: c?.created_at || new Date().toISOString(),
      });
      if (!id)
        router.replace({ pathname: "/cliente", params: { id: newId.current } });
      setEdit(false);
      setMessage("Cliente salvo com sucesso.");
    } catch (e) {
      setMessage(errorMessage(e));
    } finally {
      setBusy(false);
    }
  }
  async function remove() {
    try {
      await data.deleteCliente(id!);
      router.replace("/clientes");
    } catch (e) {
      setMessage(errorMessage(e));
    }
  }
  return (
    <Screen title={id ? "Cliente" : "Novo cliente"} refresh={data.refresh}>
      <DataState />
      {!data.loading && !data.error && (!id || c) ? (
        <>
          {edit ? (
            <View style={ui.card}>
              <Field label="Nome *" value={nome} onChangeText={setNome} />
              <Field
                label="Telefone / WhatsApp"
                value={telefone}
                onChangeText={setTelefone}
                keyboardType="phone-pad"
              />
              <Field
                label="Instagram / outro contato"
                value={instagram}
                onChangeText={setInstagram}
              />
              <Field
                label="Observações"
                value={notes}
                onChangeText={setNotes}
                multiline
              />
              <Button
                title={busy ? "Salvando…" : "Salvar cliente"}
                onPress={() => void save()}
                disabled={busy || data.busy}
              />
              <Button
                secondary
                title="Cancelar"
                onPress={() =>
                  id ? setEdit(false) : router.replace("/clientes")
                }
                disabled={busy}
              />
            </View>
          ) : (
            <>
              <View style={ui.card}>
                <Text style={ui.section}>{c?.nome}</Text>
                <Text style={ui.text}>{c?.telefone || "Sem telefone"}</Text>
                <Text style={ui.text}>
                  {c?.instagram || "Sem outro contato"}
                </Text>
                <Text style={ui.text}>
                  {c?.observacoes || "Sem observações"}
                </Text>
              </View>
              <Button
                title="+ Pedido para este cliente"
                onPress={() =>
                  router.push({
                    pathname: "/cadastro",
                    params: { clienteId: id },
                  })
                }
              />
              <Button
                secondary
                title="Editar cliente"
                onPress={() => setEdit(true)}
              />
              <Text style={ui.section}>Histórico de pedidos</Text>
              <Text style={ui.small}>
                {orders.length} pedidos · Total:{" "}
                {money(
                  orders
                    .filter((p) => p.status !== "Cancelado")
                    .reduce((n, p) => n + p.valor, 0),
                )}
              </Text>
              {orders.length ? (
                orders.map((p) => <OrderCard key={p.id} pedido={p} />)
              ) : (
                <Empty text="Este cliente ainda não possui pedidos." />
              )}
              <Button
                danger
                title="Excluir cliente"
                disabled={data.busy || orders.length > 0}
                onPress={() =>
                  confirmDelete("Excluir este cliente?", () => void remove())
                }
              />
              {orders.length > 0 && (
                <Text style={ui.small}>
                  Clientes com pedidos são mantidos para preservar o histórico.
                </Text>
              )}
            </>
          )}
          {!!message && (
            <Text accessibilityRole="alert" style={ui.text}>
              {message}
            </Text>
          )}
        </>
      ) : (
        !data.loading && !data.error && <Empty text="Cliente não encontrado." />
      )}
    </Screen>
  );
}
