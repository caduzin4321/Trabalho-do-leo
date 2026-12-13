"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Button, Card } from "@/components/ui";
import { sessaoStore } from "@/lib/users";
import { pontosRedeStore, patchPanelsStore, switchesStore, testesStore, maquinasStore } from "@/lib/storage";
import { manutencaoStore } from "@/lib/manutencao";
function csvCell(value: unknown) { let s=String(value??""); if (/^[\s]*[=+\-@\t\r]/.test(s)) s="'"+s; return '"'+s.replace(/"/g,'""')+'"'; }
function baixar(nome:string, linhas:unknown[][]) { const url=URL.createObjectURL(new Blob(["\uFEFF",linhas.map(l=>l.map(csvCell).join(";")).join("\r\n")],{type:"text/csv;charset=utf-8"})); const a=document.createElement("a"); a.href=url;a.download=nome+".csv";a.click();setTimeout(()=>URL.revokeObjectURL(url),1000); }
export default function Relatorios(){
 const router=useRouter();const [pronto,setPronto]=useState(false);useEffect(()=>{if(!sessaoStore.get()){router.replace("/");return;}setPronto(true);},[router]);if(!pronto)return null;
 const p=pontosRedeStore.list(), pp=patchPanelsStore.list(), sw=switchesStore.list(), t=testesStore.list(), m=manutencaoStore.list(), pc=maquinasStore.list();
 const docs=[{nome:"Pontos de rede",linhas:[["Código","Local","Comprimento (m)","Cabeamento"],...p.map(x=>[x.codigo,x.local,x.comprimentoMetros,x.categoriaCabo])]}, {nome:"Equipamentos",linhas:[["Tipo","Código","Local","Portas"],...pp.map(x=>["Patch panel",x.codigo,x.local,x.totalPortas]),...sw.map(x=>["Switch",x.codigo,x.local,x.totalPortas]),...pc.map(x=>[x.tipo,x.codigo,x.sala,""])]},{nome:"Certificação",linhas:[["Ponto","Data","Resultado","Comprimento (m)"],...t.map(x=>[p.find(y=>y.id===x.pontoRedeId)?.codigo??x.pontoRedeId,x.dataTeste,x.resultado,x.comprimentoMedidoM])]},{nome:"Manutenção",linhas:[["Ativo","Descrição","Prioridade","Status","Solução","Data"],...m.map(x=>[x.alvo,x.descricao,x.prioridade,x.status,x.solucao,x.criadoEm])]}];
 return <div className="mx-auto max-w-5xl space-y-5 px-5 py-16 text-white"><h1 className="text-3xl font-bold">Relatórios</h1><p className="text-slate-300">Exportação CSV dos registros atuais, sem dados de exemplo.</p><div className="grid gap-4 sm:grid-cols-2">{docs.map(d=><Card key={d.nome}><h2 className="font-bold">{d.nome}</h2><p className="my-3 text-slate-300">{d.linhas.length-1} registros</p><Button onClick={()=>baixar(d.nome,d.linhas)}>Baixar CSV</Button></Card>)}</div></div>;
}
