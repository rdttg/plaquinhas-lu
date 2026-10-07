import { useState } from "react";
import { Text, View, Linking } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useData } from "@/contexts/DataContext";
import { statuses } from "@/types/models";
import {
  Button,
  confirmDelete,
  DataState,
  Empty,
  Screen,
  ui,
} from "@/components/app-ui";
import { OrderImage } from "@/components/order-image";
import { dateLabel, errorMessage, money } from "@/utils/format";
export default function Detalhes() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const data = useData();
  const router = useRouter();
  const p = data.pedidos.find((p) => p.id === id);
  const c = data.clientes.find((c) => c.id === p?.cliente_id);
  const [error, setError] = useState("");
  async function change(status: (typeof statuses)[number]) {
    if (!p) return;
    setError("");
    try {
      const warning = await data.savePedido({ ...p, status });
      setError(warning || "");
    } catch (e) {
      setError(errorMessage(e));
    }
  }
  async function remove() {
    if (!p) return;
    try {
      const warning = await data.deletePedido(p);
      if (warning) {
        setError(warning);
        return;
      }
      router.replace("/pedidos");
    } catch (e) {
      setError(errorMessage(e));
    }
  }
  return (
    <Screen title="Detalhes do pedido" refresh={data.refresh}>
      <DataState />
      {p ? (
        <>
          <View style={ui.card}>
            <Text style={ui.section}>{c?.nome || "Cliente"}</Text>
            <Text style={ui.text}>
              {p.descricao || "Plaquinha personalizada"}
            </Text>
            <OrderImage pedido={p} />
            <Text style={ui.text}>Valor: {money(p.valor)}</Text>
            <Text style={ui.text}>
              Pago: {money(p.valor_pago)} · Restante:{" "}
              {money(p.valor - p.valor_pago)}
            </Text>
            <Text style={ui.small}>
              Pagamento: {p.forma_pagamento || "Não informado"}
            </Text>
            <Text style={ui.text}>Pedido: {dateLabel(p.data_pedido)}</Text>
            <Text style={ui.text}>Entrega: {dateLabel(p.data_entrega)}</Text>
            <Text style={ui.text}>Prioridade: {p.prioridade}</Text>
            <Text style={ui.text}>{p.observacoes || "Sem observações."}</Text>
          </View>
          <Text style={ui.section}>Status: {p.status}</Text>
          <View style={ui.row}>
            {statuses.map((s) => (
              <Button
                key={s}
                title={s}
                secondary={p.status !== s}
                disabled={data.busy}
                onPress={() => void change(s)}
              />
            ))}
          </View>
          <Button
            title="Editar pedido"
            disabled={data.busy}
            onPress={() =>
              router.push({ pathname: "/cadastro", params: { id: p.id } })
            }
          />
          {c && (
            <Button
              secondary
              title="Ver cliente e histórico"
              onPress={() =>
                router.push({ pathname: "/cliente", params: { id: c.id } })
              }
            />
          )}{" "}
          {!!c?.telefone && (
            <Button
              secondary
              title="Abrir WhatsApp"
              onPress={() => {
                const digits = c.telefone.replace(/\D/g, "");
                const number = digits.length <= 11 ? "55" + digits : digits;
                void Linking.openURL("https://wa.me/" + number).catch(() =>
                  setError("Não foi possível abrir o WhatsApp."),
                );
              }}
            />
          )}
          <Button
            danger
            title="Excluir pedido"
            disabled={data.busy}
            onPress={() =>
              confirmDelete(
                "Excluir este pedido? Esta ação não pode ser desfeita.",
                () => void remove(),
              )
            }
          />
        </>
      ) : (
        !data.loading &&
        !data.error && (
          <>
            <Empty text="Pedido não encontrado." />
            <Button
              title="Voltar aos pedidos"
              onPress={() => router.replace("/pedidos")}
            />
          </>
        )
      )}
      {!!error && <Text style={ui.error}>{error}</Text>}
    </Screen>
  );
}
