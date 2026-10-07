import AsyncStorage from "@react-native-async-storage/async-storage";
import { db } from "@/lib/supabase";
import { readLocal } from "./local";
import { uploadPhoto, persistLocalPhoto, type Photo } from "./images";
import type { LocalData } from "./local";
import { statuses } from "@/types/models";
import { parseDate, dateLabel } from "@/utils/format";
const SNAPSHOT = "@plaquinhas:migration:snapshot";
const OWNER = "@plaquinhas:migration:owner";
export async function migrationInfo() {
  const data = await readLocal();
  return {
    count: data.pedidos.length,
    clients: data.clientes.length,
    owner: await AsyncStorage.getItem(OWNER),
    done: await AsyncStorage.getItem("@plaquinhas:migration:done"),
  };
}
export async function migrate(
  owner: string,
  onProgress: (message: string) => void,
) {
  const bound = await AsyncStorage.getItem(OWNER);
  if (bound && bound !== owner)
    throw new Error(
      "Este backup já está vinculado a outra conta. Entre na conta usada na primeira importação.",
    );
  if (!bound) await AsyncStorage.setItem(OWNER, owner);
  let raw = await AsyncStorage.getItem(SNAPSHOT);
  if (!raw) {
    raw = JSON.stringify(await readLocal());
    await AsyncStorage.setItem(SNAPSHOT, raw);
  }
  const source: LocalData = JSON.parse(raw);
  const clientIds = new Map<string, string>();
  // Validate the entire snapshot before the first remote write.
  for (const c of source.clientes)
    if (!c.id || !c.nome.trim())
      throw new Error(
        "Backup contém cliente inválido. Os originais foram preservados.",
      );
  for (const p of source.pedidos) {
    if (
      !source.clientes.some((c) => c.id === p.cliente_id) ||
      !Number.isFinite(p.valor) ||
      p.valor < 0 ||
      !Number.isFinite(p.valor_pago) ||
      p.valor_pago < 0 ||
      p.valor_pago > p.valor ||
      !statuses.includes(p.status) ||
      !parseDate(dateLabel(p.data_pedido))
    )
      throw new Error(
        "Backup contém pedido inválido. Os originais foram preservados.",
      );
    if (p.data_entrega) parseDate(dateLabel(p.data_entrega));
  }
  for (const c of source.clientes) {
    const key = "local:" + c.id;
    const { data: old, error: readError } = await db()
      .from("clientes")
      .select("id")
      .eq("owner_id", owner)
      .eq("legacy_key", key)
      .maybeSingle();
    if (readError)
      throw new Error("Falha ao verificar clientes já importados.");
    if (old) {
      clientIds.set(c.id, old.id);
      continue;
    }
    const { data, error } = await db()
      .from("clientes")
      .upsert(
        { ...c, owner_id: owner, legacy_key: key },
        { onConflict: "owner_id,legacy_key", ignoreDuplicates: true },
      )
      .select("id")
      .maybeSingle();
    if (error)
      throw new Error(
        "Falha ao importar cliente. Tente novamente para retomar.",
      );
    if (data) clientIds.set(c.id, data.id);
    else {
      const { data: existing, error: e } = await db()
        .from("clientes")
        .select("id")
        .eq("owner_id", owner)
        .eq("legacy_key", key)
        .single();
      if (e) throw new Error("Falha ao retomar cliente.");
      clientIds.set(c.id, existing.id);
    }
  }
  let count = 0;
  for (const p of source.pedidos) {
    const legacy = "local:" + p.id;
    onProgress("Importando pedido " + ++count + " de " + source.pedidos.length);
    const { data: old, error: readError } = await db()
      .from("pedidos")
      .select("id,imagem_path")
      .eq("owner_id", owner)
      .eq("legacy_id", legacy)
      .maybeSingle();
    if (readError) throw new Error("Falha ao verificar pedidos importados.");
    if (old) continue;
    let image: string | null = null;
    if (p.imagem_local) {
      try {
        image = await uploadPhoto({ uri: p.imagem_local }, owner, p.id);
      } catch {
        throw new Error(
          "A foto de um pedido não pôde ser enviada. O pedido e o backup foram preservados. Restaure a foto no modo local ou selecione novamente antes de iniciar uma nova importação.",
        );
      }
    }
    const { imagem_local: local, ...row } = p;
    void local;
    const { error } = await db()
      .from("pedidos")
      .upsert(
        {
          ...row,
          cliente_id: clientIds.get(p.cliente_id),
          owner_id: owner,
          imagem_path: image,
          legacy_id: legacy,
        },
        { onConflict: "owner_id,legacy_id", ignoreDuplicates: true },
      );
    if (error)
      throw new Error(
        "Falha ao importar pedido. O backup foi mantido; tente novamente para retomar.",
      );
  }
  for (const p of source.pedidos) {
    const { data, error } = await db()
      .from("pedidos")
      .select("id,imagem_path")
      .eq("owner_id", owner)
      .eq("legacy_id", "local:" + p.id)
      .single();
    if (error || !data || (p.imagem_local && !data.imagem_path))
      throw new Error(
        "A verificação remota não terminou. O backup foi preservado.",
      );
  }
  await AsyncStorage.setItem(
    "@plaquinhas:migration:done",
    new Date().toISOString(),
  );
  onProgress("Importação verificada. Backup local preservado.");
}

export async function migrationPhotos() {
  const raw = await AsyncStorage.getItem(SNAPSHOT);
  if (!raw) return [];
  const source: LocalData = JSON.parse(raw);
  return source.pedidos
    .filter((p) => p.imagem_local)
    .map((p) => ({
      id: p.id,
      nome:
        source.clientes.find((c) => c.id === p.cliente_id)?.nome || "Cliente",
      descricao: p.descricao,
    }));
}
export async function replaceMigrationPhoto(
  owner: string,
  id: string,
  photo: Photo,
) {
  if ((await AsyncStorage.getItem(OWNER)) !== owner)
    throw new Error("Entre na conta vinculada à importação.");
  const raw = await AsyncStorage.getItem(SNAPSHOT);
  if (!raw)
    throw new Error(
      "Inicie uma importação antes de substituir fotos do backup.",
    );
  const source: LocalData = JSON.parse(raw);
  const pedido = source.pedidos.find((p) => p.id === id);
  if (!pedido) throw new Error("Pedido não encontrado no backup.");
  const { data, error } = await db()
    .from("pedidos")
    .select("id")
    .eq("owner_id", owner)
    .eq("legacy_id", "local:" + id)
    .maybeSingle();
  if (error) throw new Error("Não foi possível verificar o pedido.");
  if (data)
    throw new Error(
      "Este pedido já foi importado. Edite sua foto na área Pedidos.",
    );
  await AsyncStorage.setItem(SNAPSHOT + ":before-photo:" + Date.now(), raw);
  pedido.imagem_local = await persistLocalPhoto(photo);
  await AsyncStorage.setItem(SNAPSHOT, JSON.stringify(source));
}
