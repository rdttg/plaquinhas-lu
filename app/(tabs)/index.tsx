import { Text, View } from "react-native";
import { useRouter } from "expo-router";
import { useData } from "@/contexts/DataContext";
import { online } from "@/lib/supabase";
import {
  Button,
  DataState,
  Empty,
  Screen,
  ui,
  palette,
} from "@/components/app-ui";
import { OrderCard } from "@/components/order-card";
import { money, pending, today } from "@/utils/format";
export default function Home() {
  const { pedidos, clientes, refresh, loading, error } = useData();
  const router = useRouter();
  const active = pedidos.filter((p) => pending(p.status));
  const due = active.filter((p) => p.data_entrega === today());
  const next = active
    .filter((p) => p.data_entrega && p.data_entrega >= today())
    .sort((a, b) => a.data_entrega!.localeCompare(b.data_entrega!))
    .slice(0, 3);
  const recent = [...pedidos]
    .sort((a, b) => b.created_at.localeCompare(a.created_at))
    .slice(0, 3);
  return (
    <Screen
      title="Seu ateliê, em dia"
      subtitle="Plaquinhas Lu · cada pedido com carinho e organização"
      refresh={refresh}
    >
      {!online && (
        <Text style={ui.small}>
          Modo local · configure o Supabase para proteger seus dados online.
        </Text>
      )}
      <Button title="+ Novo pedido" onPress={() => router.push("/cadastro")} />
      <DataState />
      {!loading && !error && (
        <>
          <View style={ui.row}>
            {[
              ["Pendentes", String(active.length)],
              ["Entregas hoje", String(due.length)],
              [
                "Concluídos",
                String(pedidos.filter((p) => p.status === "Entregue").length),
              ],
              [
                "Valor dos pedidos",
                money(
                  pedidos
                    .filter((p) => p.status !== "Cancelado")
                    .reduce((n, p) => n + p.valor, 0),
                ),
              ],
            ].map(([label, value]) => (
              <View
                key={label}
                style={[ui.card, { flexGrow: 1, flexBasis: 150 }]}
              >
                <Text style={ui.small}>{label}</Text>
                <Text
                  style={{
                    fontSize: 26,
                    fontWeight: "700",
                    color: palette.rose,
                  }}
                >
                  {value}
                </Text>
              </View>
            ))}
          </View>
          <View style={ui.row}>
            <Button
              secondary
              title="Pedidos pendentes"
              onPress={() =>
                router.push({
                  pathname: "/pedidos",
                  params: { filtro: "pendentes" },
                })
              }
            />
            <Button
              secondary
              title="Concluídos"
              onPress={() =>
                router.push({
                  pathname: "/pedidos",
                  params: { filtro: "Entregue" },
                })
              }
            />
            <Button
              secondary
              title={"Clientes (" + clientes.length + ")"}
              onPress={() => router.push("/clientes")}
            />
            <Button
              secondary
              title="Entregas"
              onPress={() => router.push("/calendario")}
            />
            <Button
              secondary
              title="Configurações"
              onPress={() => router.push("/configuracoes")}
            />
          </View>
          <Text style={ui.section}>Para entregar hoje</Text>
          {due.length ? (
            due.map((p) => <OrderCard key={p.id} pedido={p} />)
          ) : (
            <Empty text="Nenhuma entrega marcada para hoje." />
          )}
          <Text style={ui.section}>Próximas entregas</Text>
          {next.length ? (
            next.map((p) => <OrderCard key={p.id} pedido={p} />)
          ) : (
            <Empty text="Seus próximos pedidos aparecerão aqui." />
          )}
          <Text style={ui.section}>Pedidos recentes</Text>
          {recent.length ? (
            recent.map((p) => <OrderCard key={p.id} pedido={p} />)
          ) : (
            <Empty text="Cadastre seu primeiro pedido para começar." />
          )}
        </>
      )}
    </Screen>
  );
}
