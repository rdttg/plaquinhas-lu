import { useEffect, useState } from "react";
import { Text, View } from "react-native";
import { useAuth } from "@/contexts/AuthContext";
import { useData } from "@/contexts/DataContext";
import { db, online } from "@/lib/supabase";
import * as ImagePicker from "expo-image-picker";
import {
  migrate,
  migrationInfo,
  migrationPhotos,
  replaceMigrationPhoto,
} from "@/services/migration";
import { exportBackup } from "@/services/backup";
import { cleanOrphanPhotos } from "@/services/cleanup";
import { Button, confirmDelete, Screen, ui } from "@/components/app-ui";
import { errorMessage } from "@/utils/format";
export default function Configuracoes() {
  const { session } = useAuth();
  const data = useData();
  const [photos, setPhotos] = useState<
    { id: string; nome: string; descricao: string }[]
  >([]);
  const [count, setCount] = useState(0);
  const [clients, setClients] = useState(0);
  const [done, setDone] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [progress, setProgress] = useState("");
  useEffect(() => {
    void migrationInfo()
      .then((info) => {
        setCount(info.count);
        setClients(info.clients);
        setDone(!!info.done);
        void migrationPhotos().then(setPhotos);
      })
      .catch((e) => setMessage(errorMessage(e)));
  }, []);
  async function run(action: () => Promise<void>) {
    if (busy) return;
    setBusy(true);
    setMessage("");
    try {
      await action();
    } catch (e) {
      setMessage(errorMessage(e));
    } finally {
      void migrationPhotos().then(setPhotos);
      setBusy(false);
    }
  }
  async function fixPhoto(id: string) {
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) throw new Error("Permita acesso às fotos.");
    const picked = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ["images"],
      allowsEditing: true,
      quality: 0.8,
      base64: true,
    });
    if (!picked.canceled) {
      const a = picked.assets[0];
      await replaceMigrationPhoto(session!.user.id, id, {
        uri: a.uri,
        base64: a.base64,
        mimeType: a.mimeType,
      });
      setMessage(
        "Foto do backup substituída. Retome a importação. O backup anterior foi preservado.",
      );
    }
  }
  async function importData() {
    if (!session) return;
    await migrate(session.user.id, setProgress);
    setDone(true);
    await data.refresh();
    setMessage(
      "Importação concluída e verificada. O backup permanece neste dispositivo.",
    );
  }
  return (
    <Screen
      title="Configurações"
      subtitle="Sua conta, seus dados e a segurança do seu ateliê."
    >
      <View style={ui.card}>
        <Text style={ui.section}>
          {online ? "Armazenamento online" : "Modo local"}
        </Text>
        <Text style={ui.text}>
          {online
            ? session?.user.email
            : "Os dados estão apenas neste dispositivo."}
        </Text>
        {online ? (
          <Button
            secondary
            title="Sair da conta"
            disabled={busy || data.busy}
            onPress={() =>
              void run(async () => {
                const { error } = await db().auth.signOut();
                if (error)
                  throw new Error("Não foi possível sair. Tente novamente.");
              })
            }
          />
        ) : (
          <Text style={ui.small}>
            Configure as variáveis EXPO_PUBLIC_SUPABASE_URL e
            EXPO_PUBLIC_SUPABASE_ANON_KEY e execute o SQL em
            supabase/migrations/001_initial.sql. O guia completo está em
            docs/CONFIGURACAO.md.
          </Text>
        )}
      </View>
      <View style={ui.card}>
        <Text style={ui.section}>Pedidos deste dispositivo</Text>
        <Text style={ui.text}>
          {count} pedidos e {clients} clientes locais detectados.
        </Text>
        <Text style={ui.small}>
          Importe na conta que será dona destes dados. O backup e os registros
          originais serão mantidos. Uma importação interrompida pode ser
          retomada sem duplicar pedidos; registros já importados não são
          sobrescritos.
        </Text>
        {done && (
          <Text style={ui.text}>Importação já concluída e verificada.</Text>
        )}
        <Button
          secondary
          title="Exportar backup local"
          disabled={busy}
          onPress={() =>
            void run(async () => {
              await exportBackup();
              setMessage(
                "Backup preparado. Guarde o arquivo em um lugar seguro.",
              );
            })
          }
        />
        {online && (
          <Button
            title={
              busy
                ? "Aguarde…"
                : done
                  ? "Verificar importação novamente"
                  : "Importar dados locais para minha conta"
            }
            disabled={busy || data.busy || (!count && !clients)}
            onPress={() =>
              confirmDelete(
                "Enviar os dados deste dispositivo para " +
                  session?.user.email +
                  "? O backup será preservado e a importação ficará vinculada a esta conta.",
                () => void run(importData),
              )
            }
          />
        )}
        {!!progress && <Text style={ui.small}>{progress}</Text>}
      </View>
      {online && photos.length > 0 && !done && (
        <View style={ui.card}>
          <Text style={ui.section}>Recuperar fotos da importação</Text>
          <Text style={ui.small}>
            Se uma foto antiga não estiver mais disponível, selecione uma nova
            para aquele pedido e retome a importação.
          </Text>
          {photos.map((p) => (
            <Button
              secondary
              key={p.id}
              title={
                "Substituir foto · " +
                p.nome +
                " · " +
                (p.descricao || p.id).slice(0, 35)
              }
              disabled={busy}
              onPress={() => void run(() => fixPhoto(p.id))}
            />
          ))}
        </View>
      )}
      {online && (
        <View style={ui.card}>
          <Text style={ui.section}>Armazenamento de fotos</Text>
          <Text style={ui.small}>
            Remova fotos sem vínculo com pedidos, criadas há mais de 24 horas.
            Fotos de pedidos existentes são preservadas.
          </Text>
          <Button
            secondary
            title="Limpar fotos sem pedido"
            disabled={busy || data.busy}
            onPress={() =>
              confirmDelete(
                "Remover fotos antigas sem vínculo com pedidos?",
                () =>
                  void run(async () => {
                    const n = await cleanOrphanPhotos(session!.user.id);
                    setMessage(n + " fotos sem pedido removidas.");
                  }),
              )
            }
          />
        </View>
      )}
      {!!message && (
        <Text accessibilityRole="alert" style={ui.text}>
          {message}
        </Text>
      )}
      <Text style={ui.small}>
        Plaquinhas Lu · produção, clientes e entregas em um só lugar.
      </Text>
    </Screen>
  );
}
