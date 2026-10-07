import { useState } from "react";
import { Pressable, Text } from "react-native";
import { useRouter } from "expo-router";
import { useData } from "@/contexts/DataContext";
import {
  Button,
  DataState,
  Empty,
  Field,
  Screen,
  ui,
} from "@/components/app-ui";
export default function Clientes() {
  const data = useData();
  const router = useRouter();
  const [search, setSearch] = useState("");
  const list = data.clientes
    .filter((c) =>
      (c.nome + " " + c.telefone + " " + c.instagram)
        .toLowerCase()
        .includes(search.toLowerCase()),
    )
    .sort((a, b) => a.nome.localeCompare(b.nome));
  return (
    <Screen
      title="Clientes"
      subtitle="Contatos e histórico de cada pessoa que compra com você."
      refresh={data.refresh}
    >
      <Button title="+ Novo cliente" onPress={() => router.push("/cliente")} />
      <Field
        label="Buscar nome ou contato"
        value={search}
        onChangeText={setSearch}
      />
      <DataState />
      {!data.loading &&
        !data.error &&
        (list.length ? (
          list.map((c) => (
            <Pressable
              accessibilityRole="button"
              key={c.id}
              onPress={() =>
                router.push({ pathname: "/cliente", params: { id: c.id } })
              }
              style={ui.card}
            >
              <Text style={[ui.text, { fontWeight: "600" }]}>{c.nome}</Text>
              <Text style={ui.small}>
                {c.telefone || "Sem telefone"}
                {c.instagram ? " · " + c.instagram : ""}
              </Text>
              <Text style={ui.small}>
                {data.pedidos.filter((p) => p.cliente_id === c.id).length}{" "}
                pedidos · Ver histórico
              </Text>
            </Pressable>
          ))
        ) : (
          <Empty text="Nenhum cliente encontrado. Cadastre seu primeiro contato." />
        ))}
    </Screen>
  );
}
