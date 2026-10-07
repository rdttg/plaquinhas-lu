export const statuses = [
  "Novo",
  "Em produção",
  "Pronto",
  "Entregue",
  "Cancelado",
] as const;
export type Status = (typeof statuses)[number];
export interface Cliente {
  id: string;
  owner_id?: string;
  nome: string;
  telefone: string;
  instagram: string;
  observacoes: string;
  created_at: string;
  updated_at?: string;
  legacy_key?: string | null;
}
export interface Pedido {
  id: string;
  owner_id?: string;
  cliente_id: string;
  descricao: string;
  valor: number;
  valor_pago: number;
  data_pedido: string;
  data_entrega: string | null;
  status: Status;
  observacoes: string;
  forma_pagamento: string;
  prioridade: "Normal" | "Alta";
  imagem_path: string | null;
  imagem_local?: string | null;
  created_at: string;
  updated_at?: string;
  legacy_id?: string | null;
}
export interface LegacyPedido {
  id: string;
  nome: string;
  valor: string;
  descricao: string;
  dataEntrega: string;
  dataCadastro: string;
  status: "Pendente" | "Entregue";
  imagem: string | null;
}
