"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { gerarCodigoEtiqueta, PADRAO_PADRAO } from "@/lib/etiquetas";
import { Input, Select, Button, Card, Label } from "@/components/ui";
import { salasStore, type Sala } from "@/lib/salas";
import { patchPanelsStore } from "@/lib/storage";
import type { PatchPanel } from "@/lib/types";

const OUTRA = "__outra__";

// "Sala 101" -> "101"; "Secretaria" -> "SECRETARIA"
function codigoDaSala(nome: string): string {
  const numeros = nome.match(/\d+/g);
  if (numeros) return numeros.join("");
  return nome
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^A-Za-z0-9]/g, "")
    .toUpperCase()
    .slice(0, 10);
}

type Modelo = "bandeira" | "simples";

interface ItemEtiqueta {
  codigo: string;
  detalhe: string;
}

const MM_PT = 2.835; // 1 mm = 2,835 pontos

// Uma etiqueta de cabo pronta para imprimir. Cores fixas (preto no branco),
// para sair igual no papel em qualquer tema do site.
function EtiquetaCabo({
  item,
  modelo,
  larguraMm,
  alturaMm,
  mostrarDetalhe,
}: {
  item: ItemEtiqueta;
  modelo: Modelo;
  larguraMm: number;
  alturaMm: number;
  mostrarDetalhe: boolean;
}) {
  const CENTRO_MM = 12; // faixa lisa que dá a volta no cabo (modelo bandeira)
  const textoMm = modelo === "bandeira" ? (larguraMm - CENTRO_MM) / 2 - 2 : larguraMm - 4;
  const fonteMm = Math.max(
    2,
    Math.min(textoMm / (Math.max(item.codigo.length, 1) * 0.66), alturaMm * (mostrarDetalhe ? 0.42 : 0.55))
  );
  const detalheMm = Math.min(alturaMm * 0.16, 2.6);

  const texto = (
    <div
      style={{
        flex: modelo === "bandeira" ? `0 0 ${(larguraMm - CENTRO_MM) / 2}mm` : "1 1 auto",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        textAlign: "center",
        overflow: "hidden",
        padding: "0 1mm",
      }}
    >
      <div
        style={{
          fontFamily: "Arial, Helvetica, sans-serif",
          fontWeight: 700,
          fontSize: `${(fonteMm * MM_PT).toFixed(1)}pt`,
          lineHeight: 1.05,
          whiteSpace: "nowrap",
        }}
      >
        {item.codigo}
      </div>
      {mostrarDetalhe && item.detalhe && (
        <div
          style={{
            marginTop: "0.8mm",
            fontFamily: "Arial, Helvetica, sans-serif",
            fontSize: `${(detalheMm * MM_PT).toFixed(1)}pt`,
            lineHeight: 1.1,
            whiteSpace: "nowrap",
          }}
        >
          {item.detalhe}
        </div>
      )}
    </div>
  );

  return (
    <div
      style={{
        boxSizing: "border-box",
        width: `${larguraMm}mm`,
        height: `${alturaMm}mm`,
        display: "flex",
        alignItems: "stretch",
        background: "#ffffff",
        color: "#000000",
        border: "0.3mm dashed #777777", // linha de corte
        breakInside: "avoid",
        pageBreakInside: "avoid",
      }}
    >
      {modelo === "bandeira" ? (
        <>
          {texto}
          <div
            style={{
              flex: `0 0 ${CENTRO_MM}mm`,
              borderLeft: "0.25mm dotted #999999",
              borderRight: "0.25mm dotted #999999",
            }}
          />
          {texto}
        </>
      ) : (
        texto
      )}
    </div>
  );
}

export default function EtiquetasPage() {
  const [padrao, setPadrao] = useState(PADRAO_PADRAO);
  const [bloco, setBloco] = useState("A");
  const [sala, setSala] = useState("101");
  const [patchPanel, setPatchPanel] = useState("PP01");
  const [porta, setPorta] = useState("1");
  const [seqInicial, setSeqInicial] = useState("1");
  const [quantidade, setQuantidade] = useState("5");

  // Salas e patch panels já cadastrados
  const [salasCad, setSalasCad] = useState<Sala[]>([]);
  const [ppsCad, setPpsCad] = useState<PatchPanel[]>([]);
  const [salaSel, setSalaSel] = useState<string>(OUTRA); // id da sala ou OUTRA
  const [ppSel, setPpSel] = useState<string>(OUTRA); // código do patch panel ou OUTRA

  useEffect(() => {
    const salas = salasStore.list();
    const pps = patchPanelsStore.list();
    setSalasCad(salas);
    setPpsCad(pps);
    if (salas.length > 0) {
      setSalaSel(salas[0].id);
      setSala(codigoDaSala(salas[0].nome));
      if (salas[0].bloco) setBloco(salas[0].bloco);
    }
    if (pps.length > 0) {
      setPpSel(pps[0].codigo);
      setPatchPanel(pps[0].codigo);
    }
  }, []);

  function escolherSala(valor: string) {
    setSalaSel(valor);
    const encontrada = salasCad.find((s) => s.id === valor);
    if (encontrada) {
      setSala(codigoDaSala(encontrada.nome));
      setBloco(encontrada.bloco ?? ""); // o bloco vem do cadastro da sala
    }
  }

  function escolherPatchPanel(valor: string) {
    setPpSel(valor);
    if (valor !== OUTRA) setPatchPanel(valor);
  }

  // Etiqueta para impressão
  const [modelo, setModelo] = useState<Modelo>("bandeira");
  const [larguraTxt, setLarguraTxt] = useState("70");
  const [alturaTxt, setAlturaTxt] = useState("25");
  const [mostrarDetalhe, setMostrarDetalhe] = useState(true);
  const [montado, setMontado] = useState(false);
  useEffect(() => setMontado(true), []);

  const seqBase = Number(seqInicial) || 1;
  const qtd = Math.max(1, Number(quantidade) || 1);

  const ppAtual = ppsCad.find((p) => p.codigo === patchPanel);
  const portaExcede =
    !!ppAtual &&
    Number.isFinite(Number(porta)) &&
    Number(porta) + qtd - 1 > ppAtual.totalPortas;

  const etiquetas = Array.from({ length: qtd }, (_, i) =>
    gerarCodigoEtiqueta(padrao, {
      bloco,
      sala,
      local: `${bloco}${sala}`,
      patchPanel,
      porta: Number(porta) + i,
      seq: seqBase + i,
    })
  );

  const larguraMm = Math.min(200, Math.max(30, Number(larguraTxt) || 70));
  const alturaMm = Math.min(100, Math.max(10, Number(alturaTxt) || 25));
  const portaBase = Number(porta);
  const itens: ItemEtiqueta[] = etiquetas.map((codigo, i) => ({
    codigo,
    detalhe: [
      `${bloco}${sala}`.trim(),
      patchPanel.trim(),
      Number.isFinite(portaBase) && porta !== "" ? `Porta ${portaBase + i}` : "",
    ]
      .filter(Boolean)
      .join(" · "),
  }));

  const folha = (
    <div style={{ display: "flex", flexWrap: "wrap", gap: "2mm", alignContent: "flex-start" }}>
      {itens.map((item, idx) => (
        <EtiquetaCabo
          key={idx}
          item={item}
          modelo={modelo}
          larguraMm={larguraMm}
          alturaMm={alturaMm}
          mostrarDetalhe={mostrarDetalhe}
        />
      ))}
    </div>
  );

  function copiarTudo() {
    navigator.clipboard.writeText(etiquetas.join("\n"));
    alert("Códigos copiados para a área de transferência!");
  }

  return (
    <div className="min-h-screen bg-transparent">
      <main className="mx-auto max-w-5xl px-4 py-8">
        <h1 className="mb-1 text-2xl font-bold text-white">
          Gerador de Etiquetas
        </h1>
        <p className="mb-6 text-sm text-slate-200">
          Defina o padrão de nomenclatura da sua equipe usando os campos{" "}
          {"{BLOCO} {SALA} {LOCAL} {PATCHPANEL} {PORTA} {SEQ}"}.
        </p>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <Card>
            <h2 className="mb-4 font-semibold text-white">Configuração</h2>
            <div className="space-y-3">
              <div>
                <Label>Padrão da etiqueta</Label>
                <Input
                  value={padrao}
                  onChange={(e) => setPadrao(e.target.value)}
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label>Sala</Label>
                  <Select value={salaSel} onChange={(e) => escolherSala(e.target.value)}>
                    {salasCad.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.nome}
                        {s.bloco ? ` (Bloco ${s.bloco})` : ""}
                      </option>
                    ))}
                    <option value={OUTRA}>Outra (digitar)</option>
                  </Select>
                </div>
                <div>
                  <Label>Bloco</Label>
                  <Input
                    value={bloco}
                    onChange={(e) => setBloco(e.target.value)}
                    placeholder="preenchido pela sala"
                  />
                </div>
              </div>
              {salasCad.length === 0 && (
                <p className="-mt-1 text-xs text-slate-400">
                  Nenhuma sala cadastrada ainda. Cadastre em “Minhas salas” para escolher aqui,
                  ou digite o bloco e a sala.
                </p>
              )}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label>Código da sala na etiqueta</Label>
                  <Input
                    value={sala}
                    onChange={(e) => setSala(e.target.value)}
                    placeholder="ex.: 101"
                  />
                </div>
                <div>
                  <Label>Patch Panel</Label>
                  {ppsCad.length > 0 ? (
                    <Select value={ppSel} onChange={(e) => escolherPatchPanel(e.target.value)}>
                      {ppsCad.map((p) => (
                        <option key={p.id} value={p.codigo}>
                          {p.codigo}
                          {p.local ? ` – ${p.local}` : ""}
                        </option>
                      ))}
                      <option value={OUTRA}>Outro (digitar)</option>
                    </Select>
                  ) : (
                    <Input
                      value={patchPanel}
                      onChange={(e) => setPatchPanel(e.target.value)}
                      placeholder="ex.: PP01"
                    />
                  )}
                </div>
              </div>
              {ppsCad.length > 0 && ppSel === OUTRA && (
                <div>
                  <Label>Código do patch panel</Label>
                  <Input
                    value={patchPanel}
                    onChange={(e) => setPatchPanel(e.target.value)}
                    placeholder="ex.: PP01"
                  />
                </div>
              )}
              {ppsCad.length === 0 && (
                <p className="-mt-1 text-xs text-slate-400">
                  Nenhum patch panel cadastrado ainda. Cadastre em Inventário para escolher aqui.
                </p>
              )}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label>Porta inicial</Label>
                  <Input
                    type="number"
                    value={porta}
                    onChange={(e) => setPorta(e.target.value)}
                  />
                  {portaExcede && ppAtual && (
                    <p className="mt-1 text-xs text-amber-300">
                      O patch panel {ppAtual.codigo} tem {ppAtual.totalPortas} portas, mas as
                      etiquetas vão até a porta {portaBase + qtd - 1}.
                    </p>
                  )}
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label>Sequencial inicial</Label>
                  <Input
                    type="number"
                    value={seqInicial}
                    onChange={(e) => setSeqInicial(e.target.value)}
                  />
                </div>
                <div>
                  <Label>Quantidade a gerar</Label>
                  <Input
                    type="number"
                    value={quantidade}
                    onChange={(e) => setQuantidade(e.target.value)}
                  />
                </div>
              </div>
              <Button onClick={copiarTudo} className="w-full">
                Copiar todos os códigos
              </Button>
            </div>
          </Card>

          <Card>
            <h2 className="mb-4 font-semibold text-white">
              Pré-visualização ({etiquetas.length})
            </h2>
            <div className="max-h-[420px] space-y-2 overflow-y-auto">
              {etiquetas.map((cod, idx) => (
                <div
                  key={idx}
                  className="flex items-center justify-between rounded-md border border-dashed border-white/10 px-3 py-2 font-mono text-sm"
                >
                  <span>{cod}</span>
                  <button
                    onClick={() => navigator.clipboard.writeText(cod)}
                    className="text-xs text-slate-400 hover:underline"
                  >
                    copiar
                  </button>
                </div>
              ))}
            </div>
          </Card>
        </div>

        {/* ---------- Etiqueta para imprimir ---------- */}
        <Card className="mt-6">
          <h2 className="mb-1 font-semibold text-white">Etiquetas para imprimir</h2>
          <p className="mb-4 text-sm text-slate-300">
            Gera as {etiquetas.length} etiquetas acima prontas para papel adesivo. Recorte na
            linha tracejada e cole no cabo.
          </p>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-4">
            <div className="sm:col-span-2">
              <Label>Modelo</Label>
              <Select value={modelo} onChange={(e) => setModelo(e.target.value as Modelo)}>
                <option value="bandeira">Bandeira (código dos dois lados, dobra no cabo)</option>
                <option value="simples">Simples (código único, enrola no cabo)</option>
              </Select>
            </div>
            <div>
              <Label>Largura (mm)</Label>
              <Input
                type="number"
                min={30}
                max={200}
                value={larguraTxt}
                onChange={(e) => setLarguraTxt(e.target.value)}
              />
            </div>
            <div>
              <Label>Altura (mm)</Label>
              <Input
                type="number"
                min={10}
                max={100}
                value={alturaTxt}
                onChange={(e) => setAlturaTxt(e.target.value)}
              />
            </div>
          </div>

          <label className="mt-3 flex items-center gap-2 text-sm text-slate-200">
            <input
              type="checkbox"
              checked={mostrarDetalhe}
              onChange={(e) => setMostrarDetalhe(e.target.checked)}
            />
            Mostrar sala, patch panel e porta embaixo do código
          </label>

          <div
            className="mt-4 overflow-x-auto rounded-md border border-white/10 p-4"
            style={{ background: "#e5e7eb" }}
            aria-label="Pré-visualização das etiquetas"
          >
            {folha}
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-3">
            <Button onClick={() => window.print()}>Imprimir etiquetas</Button>
            <span className="text-xs text-slate-400">
              Na janela de impressão, escolha escala 100% (sem “ajustar à página”) para manter o
              tamanho em milímetros.
            </span>
          </div>
        </Card>
      </main>

      {/* Cópia usada só na impressão: o resto do site some do papel */}
      {montado &&
        createPortal(
          <div id="area-impressao-raiz" style={{ display: "none" }}>
            {folha}
          </div>,
          document.body
        )}
    </div>
  );
}
