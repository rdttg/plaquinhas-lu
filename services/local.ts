import AsyncStorage from "@react-native-async-storage/async-storage";
import { randomUUID } from "expo-crypto";
import type { Cliente, Pedido, LegacyPedido } from "@/types/models";
import { parseDate, parseMoney, today } from "@/utils/format";
export const LEGACY_KEY = "@pedidos";
export const LOCAL_KEY = "@plaquinhas:v2";
export interface LocalData {
  clientes: Cliente[];
  pedidos: Pedido[];
}
export function validateLegacy(raw: string): LegacyPedido[] {
  const value: unknown = JSON.parse(raw);
  if (!Array.isArray(value))
    throw new Error(
      "O arquivo de pedidos antigos não é uma lista. O original foi preservado.",
    );
  const ids = new Set<string>();
  for (const p of value) {
    if (
      !p ||
      typeof p.id !== "string" ||
      !p.id ||
      ids.has(p.id) ||
      typeof p.nome !== "string" ||
      !p.nome.trim() ||
      typeof p.valor !== "string" ||
      typeof p.descricao !== "string" ||
      typeof p.dataCadastro !== "string" ||
      typeof p.dataEntrega !== "string" ||
      !["Pendente", "Entregue"].includes(p.status) ||
      (p.imagem !== null && typeof p.imagem !== "string")
    )
      throw new Error(
        "Há pedidos antigos inválidos ou IDs duplicados. Corrija uma cópia do backup antes de importar.",
      );
    ids.add(p.id);
    parseMoney(p.valor);
    if (!parseDate(p.dataCadastro))
      throw new Error(
        "Pedido antigo sem data de cadastro. Corrija uma cópia do backup.",
      );
    parseDate(p.dataEntrega);
  }
  return value;
}
export function convertLegacy(list: LegacyPedido[]): LocalData {
  const clientes: Cliente[] = [];
  const pedidos: Pedido[] = [];
  for (const p of list) {
    const key = p.nome.trim().toLocaleLowerCase("pt-BR");
    let c = clientes.find((c) => c.legacy_key === key);
    if (!c) {
      c = {
        id: randomUUID(),
        nome: p.nome.trim(),
        telefone: "",
        instagram: "",
        observacoes: "",
        created_at: new Date().toISOString(),
        legacy_key: key,
      };
      clientes.push(c);
    }
    pedidos.push({
      id: randomUUID(),
      cliente_id: c.id,
      descricao: p.descricao,
      valor: parseMoney(p.valor),
      valor_pago: 0,
      data_pedido: parseDate(p.dataCadastro) || today(),
      data_entrega: parseDate(p.dataEntrega),
      status: p.status === "Entregue" ? "Entregue" : "Novo",
      observacoes: "",
      forma_pagamento: "",
      prioridade: "Normal",
      imagem_path: null,
      imagem_local: p.imagem,
      created_at: new Date().toISOString(),
      legacy_id: p.id,
    });
  }
  return { clientes, pedidos };
}
export async function backupLegacy(raw: string) {
  const key = "@pedidos:backup:original";
  if (!(await AsyncStorage.getItem(key))) await AsyncStorage.setItem(key, raw);
}
export async function readLocal(): Promise<LocalData> {
  const saved = await AsyncStorage.getItem(LOCAL_KEY);
  if (saved) return JSON.parse(saved);
  const raw = await AsyncStorage.getItem(LEGACY_KEY);
  if (!raw) return { clientes: [], pedidos: [] };
  await backupLegacy(raw);
  const data = convertLegacy(validateLegacy(raw));
  await writeLocal(data);
  return data;
}
export async function writeLocal(data: LocalData) {
  await AsyncStorage.setItem(LOCAL_KEY, JSON.stringify(data));
}
