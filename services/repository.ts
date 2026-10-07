import { db, online } from "@/lib/supabase";
import { readLocal, writeLocal } from "./local";
import type { Cliente, Pedido } from "@/types/models";
import {
  persistLocalPhoto,
  removePhoto,
  uploadPhoto,
  type Photo,
} from "./images";
function check(error: unknown) {
  if (error)
    throw new Error(
      "Não foi possível acessar os dados. Verifique a conexão e a configuração do banco.",
    );
}
async function allRows<T>(table: string, owner: string): Promise<T[]> {
  const result: T[] = [];
  for (let start = 0; ; start += 500) {
    const { data, error } = await db()
      .from(table)
      .select("*")
      .eq("owner_id", owner)
      .order("created_at", { ascending: false })
      .order("id")
      .range(start, start + 499);
    check(error);
    result.push(...(data as T[]));
    if (data!.length < 500) return result;
  }
}
export async function loadData(owner?: string) {
  if (!online) return readLocal();
  if (!owner) throw new Error("Entre na sua conta.");
  const [clientes, pedidos] = await Promise.all([
    allRows<Cliente>("clientes", owner),
    allRows<Pedido>("pedidos", owner),
  ]);
  return { clientes, pedidos };
}
export async function saveCliente(cliente: Cliente, owner?: string) {
  if (!online) {
    const data = await readLocal();
    const old = data.clientes.some((c) => c.id === cliente.id);
    data.clientes = old
      ? data.clientes.map((c) => (c.id === cliente.id ? cliente : c))
      : [cliente, ...data.clientes];
    await writeLocal(data);
    return;
  }
  const { error } = await db()
    .from("clientes")
    .upsert({ ...cliente, owner_id: owner });
  check(error);
}
export async function deleteCliente(id: string, owner?: string) {
  if (!online) {
    const data = await readLocal();
    if (data.pedidos.some((p) => p.cliente_id === id))
      throw new Error(
        "Este cliente possui pedidos. Preserve o histórico antes de excluir.",
      );
    data.clientes = data.clientes.filter((c) => c.id !== id);
    await writeLocal(data);
    return;
  }
  const { error } = await db()
    .from("clientes")
    .delete()
    .eq("id", id)
    .eq("owner_id", owner!);
  if (error)
    throw new Error(
      "Não foi possível excluir. Clientes com pedidos devem ser mantidos para preservar o histórico.",
    );
}
export async function savePedido(
  pedido: Pedido,
  owner?: string,
  photo?: Photo | null,
  remove = false,
): Promise<string | null> {
  if (!online) {
    const data = await readLocal();
    const p = {
      ...pedido,
      imagem_local: photo
        ? await persistLocalPhoto(photo)
        : remove
          ? null
          : pedido.imagem_local,
    };
    data.pedidos = data.pedidos.some((x) => x.id === p.id)
      ? data.pedidos.map((x) => (x.id === p.id ? p : x))
      : [p, ...data.pedidos];
    await writeLocal(data);
    return null;
  }
  const old = pedido.imagem_path;
  const uploaded = photo ? await uploadPhoto(photo, owner!, pedido.id) : null;
  const { imagem_local: local, ...row } = pedido;
  void local;
  const { error } = await db()
    .from("pedidos")
    .upsert({
      ...row,
      owner_id: owner,
      imagem_path: uploaded || (remove ? null : old),
    });
  if (error) {
    if (uploaded) await removePhoto(uploaded).catch(() => {});
    check(error);
  }
  if (old && (uploaded || remove)) {
    try {
      await removePhoto(old);
    } catch {
      return "Pedido salvo. A foto antiga ainda está no armazenamento; use a limpeza em Configurações.";
    }
  }
  return null;
}
export async function deletePedido(
  p: Pedido,
  owner?: string,
): Promise<string | null> {
  if (!online) {
    const data = await readLocal();
    data.pedidos = data.pedidos.filter((x) => x.id !== p.id);
    await writeLocal(data);
    return null;
  }
  const { error } = await db()
    .from("pedidos")
    .delete()
    .eq("id", p.id)
    .eq("owner_id", owner!);
  check(error);
  if (p.imagem_path) {
    try {
      await removePhoto(p.imagem_path);
    } catch {
      return "Pedido excluído. A foto ficou no armazenamento; use a limpeza em Configurações.";
    }
  }
  return null;
}
