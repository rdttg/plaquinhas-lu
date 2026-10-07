import { useState } from "react";
import { Pressable, Text, View } from "react-native";
import { useData } from "@/contexts/DataContext";
import {
  Button,
  DataState,
  Empty,
  Screen,
  ui,
  palette,
} from "@/components/app-ui";
import { OrderCard } from "@/components/order-card";
import { dateLabel, pending, today } from "@/utils/format";
export default function Calendario() {
  const data = useData();
  const [month, setMonth] = useState(() => {
    const d = new Date();
    return new Date(d.getFullYear(), d.getMonth(), 1);
  });
  const [selected, setSelected] = useState(today());
  const active = data.pedidos.filter((p) => pending(p.status));
  const late = active
    .filter((p) => p.data_entrega && p.data_entrega < today())
    .sort((a, b) => a.data_entrega!.localeCompare(b.data_entrega!));
  const due = active.filter((p) => p.data_entrega === selected);
  const days = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate();
  const prefix =
    month.getFullYear() +
    "-" +
    String(month.getMonth() + 1).padStart(2, "0") +
    "-";
  function change(n: number) {
    const d = new Date(month.getFullYear(), month.getMonth() + n, 1);
    setMonth(d);
    setSelected(
      d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-01",
    );
  }
  return (
    <Screen
      title="Calendário de entregas"
      subtitle="Planeje a semana e acompanhe o que precisa sair do ateliê."
      refresh={data.refresh}
    >
      <DataState />
      {!data.loading && !data.error && (
        <>
          <View style={ui.card}>
            <View style={ui.row}>
              <Button secondary title="‹ Anterior" onPress={() => change(-1)} />
              <Text style={[ui.text, { flex: 1, textAlign: "center" }]}>
                {month.toLocaleDateString("pt-BR", {
                  month: "long",
                  year: "numeric",
                })}
              </Text>
              <Button secondary title="Próximo ›" onPress={() => change(1)} />
            </View>
            <View style={{ flexDirection: "row", flexWrap: "wrap" }}>
              {["D", "S", "T", "Q", "Q", "S", "S"].map((d, i) => (
                <View key={i} style={{ width: "14.285%", padding: 8 }}>
                  <Text style={{ textAlign: "center", color: palette.muted }}>
                    {d}
                  </Text>
                </View>
              ))}
              {Array.from({ length: month.getDay() }, (_, i) => (
                <View key={"blank" + i} style={{ width: "14.285%" }} />
              ))}
              {Array.from({ length: days }, (_, i) => {
                const iso = prefix + String(i + 1).padStart(2, "0");
                const count = active.filter(
                  (p) => p.data_entrega === iso,
                ).length;
                return (
                  <Pressable
                    key={iso}
                    accessibilityRole="button"
                    accessibilityLabel={
                      dateLabel(iso) + ", " + count + " entregas"
                    }
                    onPress={() => setSelected(iso)}
                    style={{
                      width: "14.285%",
                      paddingVertical: 10,
                      borderRadius: 10,
                      backgroundColor:
                        selected === iso
                          ? palette.rose
                          : iso === today()
                            ? palette.soft
                            : "transparent",
                      minHeight: 52,
                    }}
                  >
                    <Text
                      style={{
                        textAlign: "center",
                        color: selected === iso ? "#fff" : palette.ink,
                        fontWeight: count ? "700" : "400",
                      }}
                    >
                      {i + 1}
                    </Text>
                    <Text
                      style={{
                        textAlign: "center",
                        fontSize: 11,
                        color: selected === iso ? "#fff" : palette.rose,
                      }}
                    >
                      {count ? "● " + count : " "}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
            <Button
              secondary
              title="Ir para hoje"
              onPress={() => {
                const d = new Date();
                setMonth(new Date(d.getFullYear(), d.getMonth(), 1));
                setSelected(today());
              }}
            />
          </View>
          <Text style={ui.section}>Entregas em {dateLabel(selected)}</Text>
          {due.length ? (
            due.map((p) => <OrderCard key={p.id} pedido={p} />)
          ) : (
            <Empty text="Nenhuma entrega pendente nesta data." />
          )}
          {late.length > 0 && (
            <>
              <Text style={ui.section}>Entregas atrasadas ({late.length})</Text>
              {late.map((p) => (
                <OrderCard key={p.id} pedido={p} />
              ))}
            </>
          )}
          <Text style={ui.small}>
            {active.filter((p) => !p.data_entrega).length} pedidos pendentes
            ainda sem data de entrega.
          </Text>
        </>
      )}
    </Screen>
  );
}
