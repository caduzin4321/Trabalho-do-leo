import { createGenericStore } from "./storage";
export interface Ocorrencia {
  id: string;
  alvo: string;
  descricao: string;
  prioridade: "baixa" | "media" | "alta";
  status: "aberta" | "em andamento" | "resolvida";
  criadoEm: string;
  autor: string;
  solucao?: string;
}
export const manutencaoStore = createGenericStore<Ocorrencia>("inv:manutencao");
