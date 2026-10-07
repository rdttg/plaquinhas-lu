import { useEffect, useRef, useState } from "react";
import { Image, Text, View } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import * as ImagePicker from "expo-image-picker";
import { randomUUID } from "expo-crypto";
import { useData } from "@/contexts/DataContext";
import { statuses, type Pedido, type Cliente } from "@/types/models";
import {
  Button,
  DataState,
  Empty,
  Field,
  Screen,
  ui,
} from "@/components/app-ui";
import { OrderImage } from "@/components/order-image";
import type { Photo } from "@/services/images";
import {
  dateLabel,
  dateMask,
  errorMessage,
  moneyInput,
  parseDate,
  parseMoney,
  today,
} from "@/utils/format";
export default function Cadastro() {
  const { id, clienteId } = useLocalSearchParams<{
    id?: string;
    clienteId?: string;
  }>();
  const router = useRouter();
  const data = useData();
  const existing = data.pedidos.find((p) => p.id === id);
  const init = useRef(false);
  const [client, setClient] = useState(clienteId || "");
  const [newClient, setNewClient] = useState(!clienteId);
  const [nome, setNome] = useState("");
  const [telefone, setTelefone] = useState("");
  const [clientSearch, setClientSearch] = useState("");
  const [descricao, setDescricao] = useState("");
  const [valor, setValor] = useState("");
  const [paid, setPaid] = useState("0,00");
  const [ordered, setOrdered] = useState(dateLabel(today()));
  const [delivery, setDelivery] = useState("");
  const [status, setStatus] = useState<Pedido["status"]>("Novo");
  const [notes, setNotes] = useState("");
  const [payment, setPayment] = useState("");
  const [priority, setPriority] = useState<Pedido["prioridade"]>("Normal");
  const [photo, setPhoto] = useState<Photo | null>(null);
  const [remove, setRemove] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);
  const newId = useRef(randomUUID());
  const clientDraftId = useRef(randomUUID());
  useEffect(() => {
    if (existing && !init.current) {
      init.current = true;
      setClient(existing.cliente_id);
      setNewClient(false);
      setDescricao(existing.descricao);
      setValor(moneyInput(existing.valor));
      setPaid(moneyInput(existing.valor_pago));
      setOrdered(dateLabel(existing.data_pedido));
      setDelivery(
        existing.data_entrega ? dateLabel(existing.data_entrega) : "",
      );
      setStatus(existing.status);
      setNotes(existing.observacoes);
      setPayment(existing.forma_pagamento);
      setPriority(existing.prioridade);
    }
  }, [existing]);
  async function selectPhoto() {
    setError("");
    try {
      const permission =
        await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!permission.granted) {
        setError("Permita o acesso às fotos para escolher uma imagem.");
        return;
      }
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ["images"],
        allowsEditing: true,
        quality: 0.8,
        base64: true,
      });
      if (!result.canceled) {
        const a = result.assets[0];
        setPhoto({ uri: a.uri, base64: a.base64, mimeType: a.mimeType });
        setRemove(false);
      }
    } catch {
      setError("Não foi possível abrir as fotos. Tente novamente.");
    }
  }
  async function save() {
    if (busy || data.busy) return;
    setError("");
    setBusy(true);
    try {
      const amount = parseMoney(valor),
        amountPaid = parseMoney(paid);
      if (amountPaid > amount)
        throw new Error(
          "O valor pago não pode ser maior que o valor do pedido.",
        );
      const orderDate = parseDate(ordered);
      if (!orderDate) throw new Error("Informe a data do pedido.");
      const deliveryDate = parseDate(delivery);
      if (deliveryDate && deliveryDate < orderDate)
        throw new Error("A entrega deve ser na data do pedido ou depois.");
      let selected = client;
      if (newClient) {
        if (!nome.trim()) throw new Error("Informe o nome do cliente.");
        const c: Cliente = {
          id: clientDraftId.current,
          nome: nome.trim(),
          telefone: telefone.trim(),
          instagram: "",
          observacoes: "",
          created_at: new Date().toISOString(),
        };
        await data.saveCliente(c);
        selected = c.id;
        setClient(c.id);
        setNewClient(false);
      } else if (!data.clientes.some((c) => c.id === selected))
        throw new Error("Selecione um cliente ou cadastre um novo.");
      const p: Pedido = {
        ...(existing || {}),
        id: existing?.id || newId.current,
        cliente_id: selected,
        descricao: descricao.trim(),
        valor: amount,
        valor_pago: amountPaid,
        data_pedido: orderDate,
        data_entrega: deliveryDate,
        status,
        observacoes: notes.trim(),
        forma_pagamento: payment.trim(),
        prioridade: priority,
        imagem_path: existing?.imagem_path || null,
        imagem_local: existing?.imagem_local || null,
        created_at: existing?.created_at || new Date().toISOString(),
      };
      const warning = await data.savePedido(p, photo, remove);
      setSaved(true);
      setError(warning || "");
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  }
  if (saved)
    return (
      <Screen
        title="Pedido salvo"
        subtitle="Sua encomenda foi registrada com sucesso."
      >
        {!!error && <Text style={ui.error}>{error}</Text>}
        <Button
          title="Ver pedido"
          onPress={() =>
            router.replace({
              pathname: "/pedido",
              params: { id: id || newId.current },
            })
          }
        />
        <Button
          secondary
          title="Voltar aos pedidos"
          onPress={() => router.replace("/pedidos")}
        />
      </Screen>
    );
  return (
    <Screen
      title={id ? "Editar pedido" : "Novo pedido"}
      subtitle="Os detalhes que você precisa para produzir e entregar."
    >
      <DataState />
      {id && !existing && !data.loading && !data.error ? (
        <Empty text="Este pedido não foi encontrado." />
      ) : (
        !data.loading &&
        !data.error && (
          <>
            <View style={ui.card}>
              <Text style={ui.section}>Cliente</Text>
              <View style={ui.row}>
                <Button
                  title="Cliente existente"
                  secondary={newClient}
                  onPress={() => setNewClient(false)}
                  disabled={busy}
                />
                <Button
                  title="Novo cliente"
                  secondary={!newClient}
                  onPress={() => setNewClient(true)}
                  disabled={busy}
                />
              </View>
              {newClient ? (
                <>
                  <Field
                    label="Nome do cliente *"
                    value={nome}
                    onChangeText={setNome}
                  />
                  <Field
                    label="Telefone / WhatsApp"
                    value={telefone}
                    onChangeText={setTelefone}
                    keyboardType="phone-pad"
                  />
                </>
              ) : (
                <>
                  <Field
                    label="Buscar cliente"
                    value={clientSearch}
                    onChangeText={setClientSearch}
                  />
                  {client && (
                    <Text style={ui.small}>
                      Selecionado:{" "}
                      {data.clientes.find((c) => c.id === client)?.nome}
                    </Text>
                  )}
                  {data.clientes
                    .filter((c) =>
                      c.nome.toLowerCase().includes(clientSearch.toLowerCase()),
                    )
                    .slice(0, 20)
                    .map((c) => (
                      <Button
                        key={c.id}
                        title={
                          c.nome + (client === c.id ? " · selecionado" : "")
                        }
                        secondary={client !== c.id}
                        onPress={() => setClient(c.id)}
                      />
                    ))}
                  {!data.clientes.length && (
                    <Text style={ui.small}>
                      Cadastre um novo cliente para começar.
                    </Text>
                  )}
                </>
              )}
            </View>
            <View style={ui.card}>
              <Text style={ui.section}>Plaquinha e valores</Text>
              <Field
                label="Descrição"
                placeholder="Frase, cores, tamanho e detalhes da arte"
                value={descricao}
                onChangeText={setDescricao}
                multiline
              />
              <Field
                label="Valor (R$) *"
                placeholder="50,00"
                value={valor}
                onChangeText={setValor}
                keyboardType="decimal-pad"
              />
              <Field
                label="Valor pago (R$)"
                value={paid}
                onChangeText={setPaid}
                keyboardType="decimal-pad"
              />
              <Field
                label="Forma de pagamento"
                placeholder="Pix, dinheiro, cartão…"
                value={payment}
                onChangeText={setPayment}
              />
              <Button
                secondary
                title={photo ? "Trocar foto" : "Escolher foto"}
                onPress={() => void selectPhoto()}
                disabled={busy}
              />
              {photo ? (
                <Image
                  source={{ uri: photo.uri }}
                  style={{ width: "100%", height: 240, borderRadius: 12 }}
                />
              ) : existing && !remove ? (
                <OrderImage pedido={existing} />
              ) : null}
              {(photo || existing?.imagem_path || existing?.imagem_local) &&
                !remove && (
                  <Button
                    secondary
                    title="Remover foto"
                    onPress={() => {
                      setPhoto(null);
                      setRemove(true);
                    }}
                    disabled={busy}
                  />
                )}
            </View>
            <View style={ui.card}>
              <Text style={ui.section}>Produção e entrega</Text>
              <Field
                label="Data do pedido *"
                placeholder="DD/MM/AAAA"
                value={ordered}
                onChangeText={(v) => setOrdered(dateMask(v))}
                keyboardType="numeric"
              />
              <Field
                label="Data de entrega"
                placeholder="DD/MM/AAAA"
                value={delivery}
                onChangeText={(v) => setDelivery(dateMask(v))}
                keyboardType="numeric"
              />
              <Text style={ui.label}>Status</Text>
              <View style={ui.row}>
                {statuses.map((s) => (
                  <Button
                    key={s}
                    title={s}
                    secondary={status !== s}
                    onPress={() => setStatus(s)}
                  />
                ))}
              </View>
              <Text style={ui.label}>Prioridade</Text>
              <View style={ui.row}>
                {(["Normal", "Alta"] as const).map((s) => (
                  <Button
                    key={s}
                    title={s}
                    secondary={priority !== s}
                    onPress={() => setPriority(s)}
                  />
                ))}
              </View>
              <Field
                label="Observações"
                value={notes}
                onChangeText={setNotes}
                multiline
              />
            </View>
            {!!error && (
              <Text accessibilityRole="alert" style={ui.error}>
                {error}
              </Text>
            )}
            <Button
              title={busy ? "Salvando…" : "Salvar pedido"}
              onPress={() => void save()}
              disabled={busy || data.busy}
            />
            <Button
              secondary
              title="Cancelar"
              onPress={() =>
                router.canGoBack() ? router.back() : router.replace("/pedidos")
              }
              disabled={busy}
            />
          </>
        )
      )}
    </Screen>
  );
}
