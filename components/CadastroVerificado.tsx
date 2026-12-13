"use client";
import {useState, type FormEvent} from "react";
import {useRouter} from "next/navigation";
import {sessaoStore} from "@/lib/users";
import {loginRemoto, aplicarDados} from "@/lib/sync";
export default function CadastroVerificado({voltar}:{voltar:()=>void}) {
 const router=useRouter();
 const [etapa,E]=useState(0), [email,M]=useState(""), [codigo,C]=useState(""), [token,T]=useState(""), [nome,N]=useState(""), [senha,S]=useState(""), [confirmar,F]=useState(""), [erro,R]=useState(""), [busy,B]=useState(false);
 const pontos=senha ? Math.min(4,1+Number(senha.length>=8)+Number(senha.length>=12)+Number(/[A-Z]/.test(senha)&&/\d/.test(senha))+Number(/[^a-zA-Z0-9]/.test(senha))) : 0;
 const campo="w-full rounded-lg border border-slate-300 bg-slate-100 px-3 py-2.5 text-sm text-slate-900 outline-none focus:ring-2 focus:ring-lime-500";
 async function enviar(acao:string) {
  const r=await fetch("/api/cadastro/verificacao",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({acao,email,codigo})});
  const d=await r.json(); if(!r.ok) throw new Error(d.error); return d;
 }
 async function submit(e:FormEvent) {
  e.preventDefault(); if(busy)return; B(true);R("");
  try {
   if(etapa===0){await enviar("enviar");E(1);}
   else if(etapa===1){const d=await enviar("verificar");T(d.token);E(2);}
   else {
    if(senha!==confirmar) throw new Error("As senhas não coincidem.");
    const r=await fetch("/api/db/cadastro",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({email,token,nomeUsuario:nome,senha})});
    const d=await r.json();if(!r.ok)throw new Error(d.error);
    const login=await loginRemoto(nome,senha);if(login.tipo==="ok"){aplicarDados(login.dados);sessaoStore.set(login.usuario);router.push("/dashboard");}else{voltar();}
   }
  }catch(e){R(e instanceof Error?e.message:"Erro de conexão.");}finally{B(false);}
 }
 return <form onSubmit={submit} className="w-full max-w-sm space-y-3 text-slate-900">
 <h2 className="text-2xl font-bold">Criar conta</h2><p className="text-xs text-slate-500">Etapa {etapa+1} de 3</p>
 {etapa===0&&<label className="block text-sm">E-mail<input className={campo} type="email" required value={email} onChange={e=>M(e.target.value)} autoComplete="email"/></label>}
 {etapa===1&&<><p className="text-sm">Código enviado para {email}</p><label className="block text-sm">Código de seis dígitos<input className={campo} required pattern="[0-9]{6}" maxLength={6} inputMode="numeric" autoComplete="one-time-code" value={codigo} onChange={e=>C(e.target.value.replace(/\D/g,""))}/></label><button type="button" disabled={busy} className="text-sm underline" onClick={async()=>{B(true);R("");try{await enviar("enviar");C("");}catch(e){R(e instanceof Error?e.message:"Erro");}finally{B(false);}}}>Reenviar código</button></>}
 {etapa===2&&<><p className="text-sm text-green-700">E-mail verificado</p><input aria-label="Nome de usuário" placeholder="Nome de usuário" className={campo} required minLength={2} maxLength={40} value={nome} onChange={e=>N(e.target.value)}/><input aria-label="Senha" placeholder="Senha" type="password" autoComplete="new-password" className={campo} required minLength={6} value={senha} onChange={e=>S(e.target.value)}/><div className="flex gap-1">{[1,2,3,4].map(i=><span key={i} className="h-1.5 flex-1 rounded-full" style={{background:i<=pontos?["#ddd","#ef4444","#f59e0b","#84cc16","#16a34a"][pontos]:"#e2e8f0"}}/>)}</div><p className="text-xs" aria-live="polite">{["Digite uma senha","Fraca","Média","Forte","Muito forte"][pontos]} · mínimo de 6 caracteres</p><input aria-label="Confirmar senha" placeholder="Confirmar senha" type="password" autoComplete="new-password" className={campo} required value={confirmar} onChange={e=>F(e.target.value)}/></>}
 {erro&&<p role="alert" className="text-sm text-red-600">{erro}</p>}
 <button disabled={busy} className="w-full rounded-lg bg-lime-300 py-3 font-bold text-slate-900 disabled:opacity-50">{busy?"Aguarde...": ["Enviar código","Verificar código","Criar conta"][etapa]}</button>
 {etapa>0&&<button type="button" disabled={busy} onClick={()=>{E(0);T("");C("");R("");}} className="block text-sm underline">Alterar e-mail</button>}
 <button type="button" onClick={voltar} className="block text-sm underline">Já tenho conta</button>
 </form>;
}
