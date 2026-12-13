"use client";
import CadastroVerificado from "@/components/CadastroVerificado";
import {useRouter} from "next/navigation";
export default function RegisterPage(){const router=useRouter();return <main className="flex min-h-screen items-center justify-center p-5"><div className="w-full max-w-md rounded-2xl bg-white p-8"><CadastroVerificado voltar={()=>router.push("/")} /></div></main>}
