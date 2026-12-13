"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Button, Card, Input, Select } from "@/components/ui";
import { manutencaoStore, type Ocorrencia } from "@/lib/manutencao";
import { pontosRedeStore, patchPanelsStore, switchesStore, maquinasStore } from "@/lib/storage";
import { sessaoStore } from "@/lib/users";
export default function Manutencao() {
  const router = useRouter();
  const [autor, setAutor] = useState("");
  const [items, setItems] = useState<Ocorrencia[]>([]);
  const [ativos, setAtivos] = useState<{id:string; codigo:string}[]>([]);
  const [alvo, setAlvo] = useState("");
  const [descricao, setDescricao] = useState("");
  const [prioridade, setPrioridade] = useState<Ocorrencia["prioridade"]>("media");
  const [solucoes, setSolucoes] = useState<Record<string,string>>({});
  const [filtro, setFiltro] = useState("todos");
  useEffect(() => { const s = sessaoStore.get(); if (!s) {router.replace("/"); return;} setAutor(s.nomeUsuario); setItems(manutencaoStore.list()); setAtivos([...pontosRedeStore.list(), ...patchPanelsStore.list(), ...switchesStore.list(), ...maquinasStore.list()]); }, [router]);
  if (!autor) return null;
  function atualizar(id:string, patch:Partial<Ocorrencia>) { manutencaoStore.update(id,patch); setItems(manutencaoStore.list()); }
  return <div className="mx-auto max-w-5xl space-y-5 px-5 py-16 text-white">
    <h1 className="text-3xl font-bold">Manutenção</h1><p className="text-slate-300">Registre problemas reais e acompanhe a resolução.</p>
    <Card><form className="grid gap-3" onSubmit={e=>{e.preventDefault(); const ativo=ativos.find(a=>a.id===alvo); if(!ativo || !descricao.trim()) return; manutencaoStore.create({alvo:ativo.codigo,descricao:descricao.trim(),prioridade,status:"aberta",autor,criadoEm:new Date().toISOString()});setItems(manutencaoStore.list());setDescricao("");setAlvo("");}}>
      <label>Equipamento ou ponto<Select required value={alvo} onChange={e=>setAlvo(e.target.value)}><option value="">Selecione</option>{ativos.map(a=><option key={a.id} value={a.id}>{a.codigo}</option>)}</Select></label>
      {!ativos.length && <p className="text-sm text-slate-400">Cadastre um ativo no inventário primeiro.</p>}
      <label>Descrição<Input required maxLength={500} value={descricao} onChange={e=>setDescricao(e.target.value)}/></label>
      <label>Prioridade<Select value={prioridade} onChange={e=>setPrioridade(e.target.value as Ocorrencia["prioridade"])}><option value="baixa">Baixa</option><option value="media">Média</option><option value="alta">Alta</option></Select></label><Button disabled={!ativos.length}>Registrar ocorrência</Button>
    </form></Card>
    <label>Filtrar status<Select value={filtro} onChange={e=>setFiltro(e.target.value)}>{["todos","aberta","em andamento","resolvida"].map(v=><option key={v}>{v}</option>)}</Select></label>
    {items.filter(i=>filtro==="todos"||i.status===filtro).map(i=><Card key={i.id}><h2 className="font-bold">{i.alvo} · {i.status}</h2><p className="break-words">{i.descricao}</p><p className="text-sm text-slate-400">{i.prioridade} · {i.autor} · {new Date(i.criadoEm).toLocaleString("pt-BR")}</p>{i.status!=="resolvida"?<div className="mt-3 space-y-2">{i.status==="aberta"&&<Button variant="secondary" onClick={()=>atualizar(i.id,{status:"em andamento"})}>Iniciar atendimento</Button>}<Input aria-label="Solução" placeholder="Descreva a solução" value={solucoes[i.id]??""} onChange={e=>setSolucoes({...solucoes,[i.id]:e.target.value})}/><Button disabled={!solucoes[i.id]?.trim()} onClick={()=>atualizar(i.id,{status:"resolvida",solucao:solucoes[i.id].trim()})}>Resolver</Button></div>:<p className="mt-2 text-lime-300">Solução: {i.solucao}</p>}</Card>)}
    {!items.length&&<p>Nenhuma ocorrência registrada.</p>}
  </div>;
}
