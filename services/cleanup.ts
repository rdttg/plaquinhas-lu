import { db } from "@/lib/supabase";
import { loadData } from "./repository";
export async function cleanOrphanPhotos(owner: string) {
  const data = await loadData(owner);
  const referenced = new Set(
    data.pedidos.map((p) => p.imagem_path).filter(Boolean),
  );
  let deleted = 0;
  const candidates: string[] = [];
  async function walk(prefix: string) {
    for (let offset = 0; ; offset += 100) {
      const { data, error } = await db()
        .storage.from("pedido-imagens")
        .list(prefix, {
          limit: 100,
          offset,
          sortBy: { column: "name", order: "asc" },
        });
      if (error) throw new Error("Não foi possível verificar as fotos.");
      for (const item of data) {
        const key = prefix + "/" + item.name;
        if (item.id) {
          if (
            !referenced.has(key) &&
            item.created_at &&
            Date.now() - new Date(item.created_at).getTime() >
              24 * 60 * 60 * 1000
          )
            candidates.push(key);
        } else await walk(key);
      }
      if (data.length < 100) break;
    }
  }
  await walk(owner);
  for (let i = 0; i < candidates.length; i += 100) {
    const batch = candidates.slice(i, i + 100);
    const { error } = await db().storage.from("pedido-imagens").remove(batch);
    if (error) throw new Error("A limpeza não terminou. Tente novamente.");
    deleted += batch.length;
  }
  return deleted;
}
