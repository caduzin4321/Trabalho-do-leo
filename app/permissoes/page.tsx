"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { usuariosStore, sessaoStore, type Usuario, type Sessao } from "@/lib/users";
import { Card, Button, Badge } from "@/components/ui";

export default function PermissoesPage() {
  const router = useRouter();
  const [sessao, setSessao] = useState<Sessao | null>(null);
  const [usuarios, setUsuarios] = useState<Usuario[]>([]);
  const [mensagem, setMensagem] = useState("");

  function refresh() {
    setUsuarios(usuariosStore.list());
  }

  useEffect(() => {
    const s = sessaoStore.get();
    if (!s) {
      router.push("/");
      return;
    }
    setSessao(s);
    refresh();
  }, [router]);

  function alterar(u: Usuario, virarAdmin: boolean) {
    setMensagem("");
    const acao = virarAdmin
      ? `Tornar "${u.nomeUsuario}" administrador? Ele poderá cadastrar e remover usuários e mudar permissões.`
      : `Remover o acesso de administrador de "${u.nomeUsuario}"?`;
    if (!confirm(acao)) return;

    const r = usuariosStore.definirAdmin(u.id, virarAdmin);
    if (!r.ok) {
      setMensagem(r.erro ?? "Não foi possível alterar.");
      return;
    }
    refresh();
    setMensagem(
      virarAdmin
        ? `${u.nomeUsuario} agora é administrador.`
        : `${u.nomeUsuario} agora é usuário comum.`
    );
  }

  if (!sessao) return null;

  if (!sessao.isAdmin) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-transparent px-5">
        <div className="w-full max-w-[450px] rounded-2xl border border-white/10 bg-[#111D2A] p-10 text-center text-white">
          <h1 className="mb-4 text-2xl font-bold">Acesso restrito</h1>
          <p className="mb-6 text-sm text-slate-300">
            Somente administradores podem alterar permissões.
          </p>
          <Link href="/usuarios" className="font-bold text-lime-300 hover:underline">
            Ver usuários
          </Link>
        </div>
      </div>
    );
  }

  const admins = usuarios.filter((u) => u.isAdmin).length;

  return (
    <div className="min-h-screen bg-transparent px-5 py-10">
      <main className="mx-auto max-w-4xl">
        <div className="mb-2 flex flex-wrap items-center justify-between gap-3">
          <h1 className="text-2xl font-bold text-white">Permissões</h1>
          <Link href="/usuarios">
            <Button variant="secondary">Ver lista de usuários</Button>
          </Link>
        </div>
        <p className="mb-6 text-sm text-slate-300">
          Defina quem é administrador. Administradores cadastram e removem
          usuários e alteram permissões. Hoje há {admins}{" "}
          {admins === 1 ? "administrador" : "administradores"}.
        </p>

        {mensagem && (
          <p className="mb-4 rounded-lg border border-lime-300/20 bg-lime-300/5 px-4 py-3 text-sm text-lime-300">
            {mensagem}
          </p>
        )}

        <Card>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-white/10 text-slate-400">
                  <th className="py-2 pr-3">Usuário</th>
                  <th className="py-2 pr-3">Perfil atual</th>
                  <th className="py-2 pr-3">Ação</th>
                </tr>
              </thead>
              <tbody>
                {usuarios.map((u) => {
                  const euMesmo = u.id === sessao.id;
                  return (
                    <tr key={u.id} className="border-b border-white/10">
                      <td className="py-3 pr-3 font-medium text-white">
                        {u.nomeUsuario}
                        {euMesmo && (
                          <span className="ml-2 rounded-full bg-white/5 px-2 py-0.5 text-xs text-white">
                            você
                          </span>
                        )}
                      </td>
                      <td className="py-3 pr-3">
                        <Badge color={u.isAdmin ? "green" : "slate"}>
                          {u.isAdmin ? "Administrador" : "Usuário comum"}
                        </Badge>
                      </td>
                      <td className="py-3 pr-3">
                        {u.isAdmin ? (
                          euMesmo ? (
                            <span className="text-xs text-slate-400">
                              Não é possível alterar o próprio perfil
                            </span>
                          ) : (
                            <Button variant="secondary" onClick={() => alterar(u, false)}>
                              Remover admin
                            </Button>
                          )
                        ) : (
                          <Button onClick={() => alterar(u, true)}>
                            Tornar administrador
                          </Button>
                        )}
                      </td>
                    </tr>
                  );
                })}
                {usuarios.length === 0 && (
                  <tr>
                    <td colSpan={3} className="py-6 text-center text-slate-400">
                      Nenhum usuário cadastrado ainda.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </Card>
      </main>
    </div>
  );
}
