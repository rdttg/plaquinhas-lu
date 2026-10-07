import { useRouter } from "expo-router";
import { Pressable, Text, View } from "react-native";
import type { Pedido } from "@/types/models";
import { useData } from "@/contexts/DataContext";
import { dateLabel, money } from "@/utils/format";
import { ui, palette } from "./app-ui";
import { OrderImage } from "./order-image";
export function OrderCard({ pedido }: { pedido: Pedido }) {
  const { clientes } = useData();
  const router = useRouter();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={
        "Ver pedido de " +
        (clientes.find((c) => c.id === pedido.cliente_id)?.nome || "cliente")
      }
      onPress={() =>
        router.push({ pathname: "/pedido", params: { id: pedido.id } })
      }
      style={ui.card}
    >
      <View style={ui.row}>
        <OrderImage pedido={pedido} small />
        <View style={{ flex: 1, minWidth: 140, gap: 4 }}>
          <Text style={[ui.text, { fontWeight: "600" }]}>
            {clientes.find((c) => c.id === pedido.cliente_id)?.nome ||
              "Cliente"}
          </Text>
          <Text style={ui.small} numberOfLines={2}>
            {pedido.descricao || "Plaquinha personalizada"}
          </Text>
          <Text style={ui.small}>
            Entrega: {dateLabel(pedido.data_entrega)}
          </Text>
        </View>
        <Text style={{ fontSize: 17, fontWeight: "700", color: palette.rose }}>
          {money(pedido.valor)}
        </Text>
      </View>
      <View style={ui.row}>
        <Text style={ui.tag}>{pedido.status}</Text>
        {pedido.prioridade === "Alta" && (
          <Text style={ui.tag}>Prioridade alta</Text>
        )}
      </View>
    </Pressable>
  );
}
