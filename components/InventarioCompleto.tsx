"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { pontosRedeStore, patchPanelsStore, switchesStore } from "@/lib/storage";
import { salasStore, type Sala } from "@/lib/salas";
import type { PontoRede, PatchPanel, SwitchEquip, CategoriaCabo } from "@/lib/types";
import { Input, Select, Button, Card, Label } from "@/components/ui";


const rotuloSala = (s: Sala) => (s.bloco ? `${s.nome} — ${s.bloco}` : s.nome);

// Aviso quando ainda não existe nenhuma sala cadastrada
function SemSalas() {
  return (
    <p className="mt-1 text-xs text-amber-300">
      Nenhuma sala cadastrada.{" "}
      <Link href="/dashboard" className="font-medium underline">
        Crie uma no dashboard
      </Link>
      .
    </p>
  );
}

export default function InventarioPage() {
  const [tab, setTab] = useState<"pontos" | "patchpanels" | "switches">("pontos");

  return (
    <div className="min-h-screen bg-transparent">
      <main className="mx-auto max-w-6xl px-4 py-8">
        <h1 className="mb-1 text-2xl font-bold text-white">Inventário de Cabeamento</h1>
        <p className="mb-6 text-sm text-slate-200">
          Cadastre patch panels e switches primeiro, depois relacione cada ponto de rede a eles.
        </p>

        <div className="mb-6 flex gap-2">
          {[
            { key: "pontos", label: "Pontos de Rede" },
            { key: "patchpanels", label: "Patch Panels" },
            { key: "switches", label: "Switches" },
          ].map((t) => (
            <button
              key={t.key}
              onClick={() => setTab(t.key as typeof tab)}
              className={`rounded-md px-4 py-2 text-sm font-medium ${
                tab === t.key ? "bg-lime-300 font-bold text-[#101810]" : "bg-white/5 text-slate-300"
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {tab === "pontos" && <PontosRedeTab />}
        {tab === "patchpanels" && <PatchPanelsTab />}
        {tab === "switches" && <SwitchesTab />}
      </main>
    </div>
  );
}

// ---------- Pontos de Rede ----------

export function PontosRedeTab() {
  const [pontos, setPontos] = useState<PontoRede[]>([]);
  const [patchPanels, setPatchPanels] = useState<PatchPanel[]>([]);
  const [switches, setSwitches] = useState<SwitchEquip[]>([]);
  const [salas, setSalas] = useState<Sala[]>([]);

  const [form, setForm] = useState({
    salaId: "",
    codigo: "",
    patchPanelId: "",
    portaPatchPanel: "",
    switchId: "",
    portaSwitch: "",
    categoriaCabo: "Cat5e" as CategoriaCabo,
    comprimentoMetros: "",
    observacoes: "",
  });

  function refresh() {
    setPontos(pontosRedeStore.list());
    setPatchPanels(patchPanelsStore.list());
    setSwitches(switchesStore.list());
    setSalas(salasStore.list());
  }

  useEffect(refresh, []);

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const sala = salas.find((s) => s.id === form.salaId);
    if (!form.codigo || !sala || !form.patchPanelId || !form.switchId) {
      alert("Preencha ao menos sala, código, patch panel e switch.");
      return;
    }
    const pp = patchPanels.find(x=>x.id===form.patchPanelId), sw = switches.find(x=>x.id===form.switchId);
    const a=Number(form.portaPatchPanel), b=Number(form.portaSwitch);
    if (!pp || !sw || !Number.isInteger(a) || !Number.isInteger(b) || a<1 || b<1 || a>pp.totalPortas || b>sw.totalPortas || pontos.some(x=> (x.patchPanelId===pp.id&&x.portaPatchPanel===a)||(x.switchId===sw.id&&x.portaSwitch===b))) { alert("Portas inválidas ou já ocupadas."); return; }
    pontosRedeStore.create({
      codigo: form.codigo,
      sala: sala.slug || sala.id,
      local: sala.nome,
      ambiente: sala.bloco ?? "",
      patchPanelId: form.patchPanelId,
      portaPatchPanel: Number(form.portaPatchPanel) || 0,
      switchId: form.switchId,
      portaSwitch: Number(form.portaSwitch) || 0,
      categoriaCabo: "Cat5e",
      comprimentoMetros: Number(form.comprimentoMetros) || 0,
      observacoes: form.observacoes,
      criadoEm: new Date().toISOString(),
    });
    setForm({ ...form, codigo: "", portaPatchPanel: "", portaSwitch: "", comprimentoMetros: "", observacoes: "" });
    refresh();
  }

  function remover(id: string) {
    if (confirm("Remover este ponto de rede?")) {
      pontosRedeStore.remove(id);
      refresh();
    }
  }

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
      <Card className="lg:col-span-1">
        <h2 className="mb-4 font-semibold text-white">Novo Ponto de Rede</h2>
        <form onSubmit={handleSubmit} className="space-y-3">
          <div>
            <Label>Sala</Label>
            <Select value={form.salaId} onChange={(e) => setForm({ ...form, salaId: e.target.value })}>
              <option value="">Selecione a sala...</option>
              {salas.map((s) => (
                <option key={s.id} value={s.id}>{rotuloSala(s)}</option>
              ))}
            </Select>
            {salas.length === 0 && <SemSalas />}
          </div>
          <div>
            <Label>Código do ponto</Label>
            <Input value={form.codigo} onChange={(e) => setForm({ ...form, codigo: e.target.value })} placeholder="ex: A-101-PT01" />
          </div>
          <div>
            <Label>Patch Panel</Label>
            <Select value={form.patchPanelId} onChange={(e) => setForm({ ...form, patchPanelId: e.target.value })}>
              <option value="">Selecione...</option>
              {patchPanels.map((p) => (
                <option key={p.id} value={p.id}>{p.codigo} ({p.local})</option>
              ))}
            </Select>
          </div>
          <div>
            <Label>Porta do Patch Panel</Label>
            <Input type="number" value={form.portaPatchPanel} onChange={(e) => setForm({ ...form, portaPatchPanel: e.target.value })} />
          </div>
          <div>
            <Label>Switch</Label>
            <Select value={form.switchId} onChange={(e) => setForm({ ...form, switchId: e.target.value })}>
              <option value="">Selecione...</option>
              {switches.map((s) => (
                <option key={s.id} value={s.id}>{s.codigo} ({s.local})</option>
              ))}
            </Select>
          </div>
          <div>
            <Label>Porta do Switch</Label>
            <Input type="number" value={form.portaSwitch} onChange={(e) => setForm({ ...form, portaSwitch: e.target.value })} />
          </div>
          <div>
            <Label>Padrão de cabeamento</Label>
            <p className="rounded-md bg-white/5 px-3 py-2 text-sm text-white">CAT 5e</p>
          </div>
          <div>
            <Label>Comprimento (metros)</Label>
            <Input type="number" step="0.1" value={form.comprimentoMetros} onChange={(e) => setForm({ ...form, comprimentoMetros: e.target.value })} />
          </div>
          <div>
            <Label>Observações</Label>
            <Input value={form.observacoes} onChange={(e) => setForm({ ...form, observacoes: e.target.value })} />
          </div>
          <Button type="submit" className="w-full">Cadastrar Ponto</Button>
        </form>
      </Card>

      <Card className="lg:col-span-2">
        <h2 className="mb-4 font-semibold text-white">Pontos Cadastrados ({pontos.length})</h2>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-white/10 text-slate-400">
                <th className="py-2 pr-3">Código</th>
                <th className="py-2 pr-3">Sala / Bloco</th>
                <th className="py-2 pr-3">Patch Panel</th>
                <th className="py-2 pr-3">Switch</th>
                <th className="py-2 pr-3">Categoria</th>
                <th className="py-2 pr-3">Comp. (m)</th>
                <th className="py-2 pr-3"></th>
              </tr>
            </thead>
            <tbody>
              {pontos.map((p) => {
                const pp = patchPanels.find((x) => x.id === p.patchPanelId);
                const sw = switches.find((x) => x.id === p.switchId);
                return (
                  <tr key={p.id} className="border-b border-white/10 text-white">
                    <td className="py-2 pr-3 font-medium">{p.codigo}</td>
                    <td className="py-2 pr-3">
                      {p.local}
                      {p.ambiente && <span className="block text-xs text-slate-400">{p.ambiente}</span>}
                    </td>
                    <td className="py-2 pr-3">{pp ? `${pp.codigo} / porta ${p.portaPatchPanel}` : "—"}</td>
                    <td className="py-2 pr-3">{sw ? `${sw.codigo} / porta ${p.portaSwitch}` : "—"}</td>
                    <td className="py-2 pr-3">{p.categoriaCabo}</td>
                    <td className="py-2 pr-3">{p.comprimentoMetros}</td>
                    <td className="py-2 pr-3">
                      <button onClick={() => remover(p.id)} className="text-xs text-red-400 hover:underline">
                        remover
                      </button>
                    </td>
                  </tr>
                );
              })}
              {pontos.length === 0 && (
                <tr><td colSpan={7} className="py-6 text-center text-slate-400">Nenhum ponto cadastrado ainda.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}

// ---------- Patch Panels ----------

export function PatchPanelsTab() {
  const [items, setItems] = useState<PatchPanel[]>([]);
  const [salas, setSalas] = useState<Sala[]>([]);
  const [form, setForm] = useState({ codigo: "", salaId: "", totalPortas: "24" });

  function refresh() {
    setItems(patchPanelsStore.list());
    setSalas(salasStore.list());
  }
  useEffect(refresh, []);

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const sala = salas.find((s) => s.id === form.salaId);
    if (!form.codigo || !sala) {
      alert("Preencha o código e selecione a sala.");
      return;
    }
    patchPanelsStore.create({ codigo: form.codigo, local: sala.nome, totalPortas: Number(form.totalPortas) || 24 });
    setForm({ ...form, codigo: "", totalPortas: "24" });
    refresh();
  }

  function remover(id: string) {
    if (pontosRedeStore.list().some(p=>p.patchPanelId===id)) { alert("Existem pontos vinculados."); return; }
    if (confirm("Remover este patch panel?")) { patchPanelsStore.remove(id); refresh(); }
  }

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
      <Card>
        <h2 className="mb-4 font-semibold text-white">Novo Patch Panel</h2>
        <form onSubmit={handleSubmit} className="space-y-3">
          <div>
            <Label>Sala</Label>
            <Select value={form.salaId} onChange={(e) => setForm({ ...form, salaId: e.target.value })}>
              <option value="">Selecione a sala...</option>
              {salas.map((s) => (
                <option key={s.id} value={s.id}>{rotuloSala(s)}</option>
              ))}
            </Select>
            {salas.length === 0 && <SemSalas />}
          </div>
          <div><Label>Código</Label><Input value={form.codigo} onChange={(e) => setForm({ ...form, codigo: e.target.value })} placeholder="ex: PP-RACK1-01" /></div>
          <div><Label>Total de portas</Label><Input type="number" value={form.totalPortas} onChange={(e) => setForm({ ...form, totalPortas: e.target.value })} /></div>
          <Button type="submit" className="w-full">Cadastrar</Button>
        </form>
      </Card>
      <Card className="lg:col-span-2">
        <h2 className="mb-4 font-semibold text-white">Patch Panels ({items.length})</h2>
        <table className="w-full text-left text-sm">
          <thead><tr className="border-b border-white/10 text-slate-400"><th className="py-2 pr-3">Código</th><th className="py-2 pr-3">Sala</th><th className="py-2 pr-3">Portas</th><th></th></tr></thead>
          <tbody>
            {items.map((i) => (
              <tr key={i.id} className="border-b border-white/10 text-white">
                <td className="py-2 pr-3 font-medium">{i.codigo}</td>
                <td className="py-2 pr-3">{i.local}</td>
                <td className="py-2 pr-3">{i.totalPortas}</td>
                <td><button onClick={() => remover(i.id)} className="text-xs text-red-400 hover:underline">remover</button></td>
              </tr>
            ))}
            {items.length === 0 && <tr><td colSpan={4} className="py-6 text-center text-slate-400">Nenhum patch panel cadastrado.</td></tr>}
          </tbody>
        </table>
      </Card>
    </div>
  );
}

// ---------- Switches ----------

export function SwitchesTab() {
  const [items, setItems] = useState<SwitchEquip[]>([]);
  const [salas, setSalas] = useState<Sala[]>([]);
  const [form, setForm] = useState({ codigo: "", salaId: "", totalPortas: "24", modelo: "" });

  function refresh() {
    setItems(switchesStore.list());
    setSalas(salasStore.list());
  }
  useEffect(refresh, []);

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const sala = salas.find((s) => s.id === form.salaId);
    if (!form.codigo || !sala) {
      alert("Preencha o código e selecione a sala.");
      return;
    }
    switchesStore.create({ codigo: form.codigo, local: sala.nome, totalPortas: Number(form.totalPortas) || 24, modelo: form.modelo });
    setForm({ ...form, codigo: "", totalPortas: "24", modelo: "" });
    refresh();
  }

  function remover(id: string) {
    if (pontosRedeStore.list().some(p=>p.switchId===id)) { alert("Existem pontos vinculados."); return; }
    if (confirm("Remover este switch?")) { switchesStore.remove(id); refresh(); }
  }

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
      <Card>
        <h2 className="mb-4 font-semibold text-white">Novo Switch</h2>
        <form onSubmit={handleSubmit} className="space-y-3">
          <div>
            <Label>Sala</Label>
            <Select value={form.salaId} onChange={(e) => setForm({ ...form, salaId: e.target.value })}>
              <option value="">Selecione a sala...</option>
              {salas.map((s) => (
                <option key={s.id} value={s.id}>{rotuloSala(s)}</option>
              ))}
            </Select>
            {salas.length === 0 && <SemSalas />}
          </div>
          <div><Label>Código</Label><Input value={form.codigo} onChange={(e) => setForm({ ...form, codigo: e.target.value })} placeholder="ex: SW-RACK1-01" /></div>
          <div><Label>Modelo</Label><Input value={form.modelo} onChange={(e) => setForm({ ...form, modelo: e.target.value })} placeholder="ex: Cisco SG350" /></div>
          <div><Label>Total de portas</Label><Input type="number" value={form.totalPortas} onChange={(e) => setForm({ ...form, totalPortas: e.target.value })} /></div>
          <Button type="submit" className="w-full">Cadastrar</Button>
        </form>
      </Card>
      <Card className="lg:col-span-2">
        <h2 className="mb-4 font-semibold text-white">Switches ({items.length})</h2>
        <table className="w-full text-left text-sm">
          <thead><tr className="border-b border-white/10 text-slate-400"><th className="py-2 pr-3">Código</th><th className="py-2 pr-3">Sala</th><th className="py-2 pr-3">Modelo</th><th className="py-2 pr-3">Portas</th><th></th></tr></thead>
          <tbody>
            {items.map((i) => (
              <tr key={i.id} className="border-b border-white/10 text-white">
                <td className="py-2 pr-3 font-medium">{i.codigo}</td>
                <td className="py-2 pr-3">{i.local}</td>
                <td className="py-2 pr-3">{i.modelo}</td>
                <td className="py-2 pr-3">{i.totalPortas}</td>
                <td><button onClick={() => remover(i.id)} className="text-xs text-red-400 hover:underline">remover</button></td>
              </tr>
            ))}
            {items.length === 0 && <tr><td colSpan={5} className="py-6 text-center text-slate-400">Nenhum switch cadastrado.</td></tr>}
          </tbody>
        </table>
      </Card>
    </div>
  );
}