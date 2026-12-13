"use client";
import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { salasStore } from '@/lib/salas';
import { pontosRedeStore, patchPanelsStore, switchesStore, maquinasStore } from '@/lib/storage';
export default function Busca({admin}: {admin:boolean}) {
 const [aberta,setAberta]=useState(false), [q,setQ]=useState('');
 const input=useRef<HTMLInputElement>(null);
 useEffect(()=>{const fn=(e:KeyboardEvent)=>{if(e.key==='Escape')setAberta(false); if(e.key==='/'&&!e.ctrlKey&&!e.metaKey&&!e.altKey&&!(e.target instanceof HTMLElement && e.target.closest('input,textarea,select,[contenteditable]'))){e.preventDefault();setAberta(true);}};window.addEventListener('keydown',fn);return()=>window.removeEventListener('keydown',fn);},[]);
 useEffect(()=>{if(aberta)input.current?.focus();},[aberta]);
 const paginas=[['Visão geral','/dashboard'],['Inventário','/inventario'],['Pontos de rede','/equipamentos/pontos'],['Patch panels','/equipamentos/patch'],['Switches','/equipamentos/switches'],['Dispositivos','/equipamentos/dispositivos'],['Etiquetas','/etiquetas'],['Certificação','/certificacao'],['Manutenção','/manutencao'],['Relatórios','/relatorios'],['Configurações','/configuracoes'],...(admin?[['Usuários','/usuarios'],['Permissões','/permissoes'],['Criar conta','/register']]:[])];
 const itens=[...paginas,...salasStore.list().map(s=>[s.nome,`/salas/${encodeURIComponent(s.slug||s.id)}`]),...([[pontosRedeStore.list(),'/equipamentos/pontos'],[patchPanelsStore.list(),'/equipamentos/patch'],[switchesStore.list(),'/equipamentos/switches'],[maquinasStore.list(),'/equipamentos/dispositivos']] as [{codigo:string}[],string][]).flatMap(([items,url])=>typeof items==='string'?[]:items.map(i=>[i.codigo,String(url)]))];
 const normal=(s:string)=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
 const resultados=itens.filter(i=>normal(i[0]).includes(normal(q))).slice(0,30);
 return <><button onClick={()=>{setQ('');setAberta(true)}} className="w-full rounded-xl border border-white/10 px-3 py-2 text-left text-sm text-slate-300 hover:bg-white/10">⌕ Pesquisar <span className="float-right">/</span></button>{aberta&&<div className="fixed inset-0 z-[100] flex items-start justify-center bg-black/70 p-4 pt-[12vh]" onClick={()=>setAberta(false)}><section role="dialog" aria-modal="true" aria-label="Pesquisa" className="w-full max-w-xl rounded-xl border border-white/10 bg-[#111D2A] p-4 shadow-xl" onClick={e=>e.stopPropagation()}><div className="flex gap-2"><input ref={input} value={q} onChange={e=>setQ(e.target.value)} placeholder="Pesquisar páginas, salas e equipamentos" className="min-w-0 flex-1 rounded-lg bg-[#0C141F] p-3 text-white"/><button onClick={()=>setAberta(false)} aria-label="Fechar pesquisa">✕</button></div><div className="mt-3 max-h-[55vh] overflow-auto">{resultados.map(([nome,url],i)=><Link key={i} href={url} onClick={()=>setAberta(false)} className="block rounded-lg p-3 text-slate-200 hover:bg-lime-300 hover:text-black">{nome}</Link>)}{!resultados.length&&<p className="p-3 text-slate-400">Nenhum resultado.</p>}</div></section></div>}</>;
}
