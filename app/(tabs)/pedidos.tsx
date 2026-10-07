import { useEffect, useState } from "react";
import { Text, View } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useData } from "@/contexts/DataContext";
import { statuses } from "@/types/models";
import {
  Button,
  DataState,
  Empty,
  Field,
  Screen,
  ui,
} from "@/components/app-ui";
import { OrderCard } from "@/components/order-card";
import { dateMask, parseDate, pending } from "@/utils/format";
export default function Pedidos() {
  const { pedidos, clientes, refresh, loading, error } = useData();
  const { filtro } = useLocalSearchParams<{ filtro?: string }>();
  const [status, setStatus] = useState(filtro || "Todos");
  const [search, setSearch] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const router = useRouter();
  useEffect(() => {
    setStatus(filtro || "Todos");
  }, [filtro]);
  let dateError = "";
  let start: string | null = null,
    end: string | null = null;
  try {
    start = parseDate(from);
    end = parseDate(to);
    if (start && end && start > end)
      dateError = "A data inicial deve vir antes da final.";
  } catch {
    dateError = "Preencha datas válidas para filtrar por entrega.";
  }
  const list = pedidos
    .filter((p) => {
      const c = clientes.find((c) => c.id === p.cliente_id);
      return (
        (status === "Todos" ||
          (status === "pendentes" ? pending(p.status) : p.status === status)) &&
        (c?.nome + " " + c?.telefone + " " + p.descricao)
          .toLowerCase()
          .includes(search.toLowerCase()) &&
        (!start || (!!p.data_entrega && p.data_entrega >= start)) &&
        (!end || (!!p.data_entrega && p.data_entrega <= end))
      );
    })
    .sort((a, b) => b.created_at.localeCompare(a.created_at));
  return (
    <Screen
      title="Pedidos"
      subtitle="Encontre cada encomenda e acompanhe sua produção."
      refresh={refresh}
    >
      <Button title="+ Novo pedido" onPress={() => router.push("/cadastro")} />
      <Field
        label="Buscar cliente, telefone ou descrição"
        value={search}
        onChangeText={setSearch}
      />
      <View style={ui.row}>
        {["Todos", ...statuses, "pendentes"].map((s) => (
          <Button
            key={s}
            title={s === "pendentes" ? "Pendentes" : s}
            secondary={status !== s}
            onPress={() => setStatus(s)}
          />
        ))}
      </View>
      <Text style={ui.label}>Período de entrega</Text>
      <View style={ui.row}>
        <View style={{ flex: 1, minWidth: 140 }}>
          <Field
            label="De"
            placeholder="DD/MM/AAAA"
            value={from}
            onChangeText={(v) => setFrom(dateMask(v))}
            keyboardType="numeric"
          />
        </View>
        <View style={{ flex: 1, minWidth: 140 }}>
          <Field
            label="Até"
            placeholder="DD/MM/AAAA"
            value={to}
            onChangeText={(v) => setTo(dateMask(v))}
            keyboardType="numeric"
          />
        </View>
      </View>
      {!!dateError && <Text style={ui.error}>{dateError}</Text>}
      <DataState />
      {!loading &&
        !error &&
        !dateError &&
        (list.length ? (
          list.map((p) => <OrderCard key={p.id} pedido={p} />)
        ) : (
          <Empty text="Nenhum pedido encontrado para estes filtros." />
        ))}
    </Screen>
  );
}
