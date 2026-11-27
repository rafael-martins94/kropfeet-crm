import { useEffect, useState } from "react";
import { Modal } from "../Modal";
import { GhostButton, PrimaryButton } from "../PrimaryButton";
import { IconPrinter } from "../Icons";
import {
  ETIQUETA_ALTURA_MM,
  ETIQUETA_BARCODE_ALTURA_MM,
  ETIQUETA_GAP_MM,
  ETIQUETA_LARGURA_MM,
  ETIQUETA_PADDING_MM,
  ETIQUETA_SKU_FONTE_LIMITE_MM,
  ETIQUETA_SKU_FONTE_MIN_MM,
  ETIQUETA_SKU_FONTE_PADRAO_MM,
  ETIQUETA_SKU_FONTE_PASSO_MM,
  calcularTamanhoFonteSkuMm,
  gerarBarcodeSvg,
  imprimirEtiquetaItem,
  mmParaPt,
  normalizarFonteSkuMm,
} from "../../utils/etiquetaItem";
import { configuracaoAppService } from "../../services/configuracao-app";

const ATRASO_SALVAR_FONTE_MS = 500;

interface EtiquetaItemModalProps {
  open: boolean;
  onClose: () => void;
  sku: string;
}

export function EtiquetaItemModal({ open, onClose, sku }: EtiquetaItemModalProps) {
  const [barcodeSvg, setBarcodeSvg] = useState("");
  const [fonteTetoMm, setFonteTetoMm] = useState(ETIQUETA_SKU_FONTE_PADRAO_MM);
  const [carregandoFonte, setCarregandoFonte] = useState(false);
  const [fontePendente, setFontePendente] = useState<number | null>(null);
  const [erroFonte, setErroFonte] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    let cancelado = false;
    setCarregandoFonte(true);
    setErroFonte(null);
    configuracaoAppService
      .obterFonteSkuEtiquetaMm()
      .then((valor) => {
        if (cancelado) return;
        setFonteTetoMm(normalizarFonteSkuMm(valor ?? ETIQUETA_SKU_FONTE_PADRAO_MM));
      })
      .catch(() => {
        if (!cancelado) setErroFonte("Não foi possível carregar o tamanho salvo; usando o padrão.");
      })
      .finally(() => {
        if (!cancelado) setCarregandoFonte(false);
      });
    return () => {
      cancelado = true;
    };
  }, [open]);

  useEffect(() => {
    if (fontePendente === null) return;
    const timer = window.setTimeout(() => {
      configuracaoAppService
        .salvarFonteSkuEtiquetaMm(fontePendente)
        .then(() => setErroFonte(null))
        .catch(() => setErroFonte("Não foi possível salvar o tamanho no sistema."))
        .finally(() => setFontePendente((atual) => (atual === fontePendente ? null : atual)));
    }, ATRASO_SALVAR_FONTE_MS);
    return () => window.clearTimeout(timer);
  }, [fontePendente]);

  const ajustarFonte = (valor: number) => {
    const normalizado = normalizarFonteSkuMm(valor);
    setFonteTetoMm(normalizado);
    setFontePendente(normalizado);
  };

  useEffect(() => {
    if (!open || !sku.trim()) {
      setBarcodeSvg("");
      return;
    }
    try {
      setBarcodeSvg(gerarBarcodeSvg(sku.trim()));
    } catch {
      setBarcodeSvg("");
    }
  }, [open, sku]);

  const previewWidth = 372;
  const previewHeight = Math.round(
    (previewWidth / ETIQUETA_LARGURA_MM) * ETIQUETA_ALTURA_MM,
  );
  const escala = previewWidth / ETIQUETA_LARGURA_MM;
  const paddingPx = Math.round(ETIQUETA_PADDING_MM * escala);
  const gapPx = Math.round(ETIQUETA_GAP_MM * escala);
  const fonteAplicadaMm = calcularTamanhoFonteSkuMm(sku, fonteTetoMm);
  const fonteSkuPx = fonteAplicadaMm * escala;
  const fonteLimitadaPeloEspaco = fonteAplicadaMm < fonteTetoMm;
  const colunaLarguraPx = Math.round((previewWidth - paddingPx * 2 - gapPx) / 2);
  const barcodeAlturaPx = Math.round(ETIQUETA_BARCODE_ALTURA_MM * escala);

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Imprimir etiqueta"
      description={`Brother QL-810W · ${ETIQUETA_LARGURA_MM} × ${ETIQUETA_ALTURA_MM} mm`}
      footer={
        <>
          <GhostButton onClick={onClose}>Cancelar</GhostButton>
          <PrimaryButton
            icon={<IconPrinter width={16} height={16} />}
            disabled={!sku.trim() || !barcodeSvg || carregandoFonte}
            onClick={() => imprimirEtiquetaItem(sku.trim(), fonteTetoMm)}
          >
            Imprimir
          </PrimaryButton>
        </>
      }
    >
      <div className="space-y-4">
        <p className="text-xs text-ink-soft">
          SKU e código de barras em duas colunas, cada um centralizado na sua área. Na impressão, selecione a impressora Brother QL-810W
          e confirme o tamanho da etiqueta ({ETIQUETA_LARGURA_MM} × {ETIQUETA_ALTURA_MM} mm).
        </p>

        <div className="space-y-2">
          <div className="flex items-center justify-between gap-3">
            <label htmlFor="etiqueta-fonte-sku" className="text-sm font-medium text-ink">
              Tamanho do SKU
            </label>
            <span className="text-sm tabular-nums text-ink-soft">
              {fonteTetoMm.toLocaleString("pt-BR")} mm · ~{mmParaPt(fonteTetoMm)} pt
            </span>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => ajustarFonte(fonteTetoMm - ETIQUETA_SKU_FONTE_PASSO_MM)}
              disabled={carregandoFonte || fonteTetoMm <= ETIQUETA_SKU_FONTE_MIN_MM}
              className="btn-secondary h-8 w-8 shrink-0 justify-center px-0 disabled:cursor-not-allowed disabled:opacity-50"
              aria-label="Diminuir fonte do SKU"
            >
              −
            </button>
            <input
              id="etiqueta-fonte-sku"
              type="range"
              min={ETIQUETA_SKU_FONTE_MIN_MM}
              max={ETIQUETA_SKU_FONTE_LIMITE_MM}
              step={ETIQUETA_SKU_FONTE_PASSO_MM}
              value={fonteTetoMm}
              disabled={carregandoFonte}
              onChange={(e) => ajustarFonte(Number(e.target.value))}
              className="min-w-0 flex-1 accent-current"
            />
            <button
              type="button"
              onClick={() => ajustarFonte(fonteTetoMm + ETIQUETA_SKU_FONTE_PASSO_MM)}
              disabled={carregandoFonte || fonteTetoMm >= ETIQUETA_SKU_FONTE_LIMITE_MM}
              className="btn-secondary h-8 w-8 shrink-0 justify-center px-0 disabled:cursor-not-allowed disabled:opacity-50"
              aria-label="Aumentar fonte do SKU"
            >
              +
            </button>
          </div>
          <div className="flex items-start justify-between gap-3 text-xs text-ink-faint">
            <span className={erroFonte ? "text-red-600" : undefined}>
              {erroFonte
                ? erroFonte
                : carregandoFonte
                  ? "Carregando o tamanho salvo…"
                  : fonteLimitadaPeloEspaco
                    ? `Este SKU só cabe com ${fonteAplicadaMm.toLocaleString("pt-BR")} mm; a fonte foi reduzida para não sair da etiqueta.`
                    : fontePendente !== null
                      ? "Salvando…"
                      : "O tamanho fica salvo no sistema e vale para todas as etiquetas e computadores."}
            </span>
            {!carregandoFonte && fonteTetoMm !== ETIQUETA_SKU_FONTE_PADRAO_MM ? (
              <button
                type="button"
                onClick={() => ajustarFonte(ETIQUETA_SKU_FONTE_PADRAO_MM)}
                className="shrink-0 font-medium text-ink-soft underline-offset-2 hover:text-ink hover:underline"
              >
                Voltar ao padrão ({ETIQUETA_SKU_FONTE_PADRAO_MM} mm)
              </button>
            ) : null}
          </div>
        </div>

        <div className="flex justify-center rounded-xl border border-line bg-surface-muted p-4">
          <div
            className="flex overflow-hidden rounded-xl border border-line bg-white text-black shadow-sm"
            style={{
              width: `${previewWidth}px`,
              height: `${previewHeight}px`,
              padding: `${paddingPx}px`,
              gap: `${gapPx}px`,
            }}
          >
            <div
              className="flex min-w-0 flex-1 items-center justify-center"
              style={{ width: `${colunaLarguraPx}px` }}
            >
              <span
                className="text-center font-bold leading-none"
                style={{
                  fontSize: `${fonteSkuPx}px`,
                  fontFamily: "Arial, Helvetica, sans-serif",
                  wordBreak: "break-all",
                }}
              >
                {sku.trim() || "—"}
              </span>
            </div>
            <div
              className="flex min-w-0 flex-1 items-center justify-center [&_svg]:block [&_svg]:h-auto [&_svg]:w-auto"
              style={{
                width: `${colunaLarguraPx}px`,
                height: `${previewHeight - paddingPx * 2}px`,
              }}
            >
              {barcodeSvg ? (
                <div
                  className="flex items-center justify-center [&_svg]:block [&_svg]:h-auto [&_svg]:max-h-full [&_svg]:max-w-full [&_svg]:w-auto"
                  style={{ maxHeight: `${barcodeAlturaPx}px`, maxWidth: "100%" }}
                  dangerouslySetInnerHTML={{ __html: barcodeSvg }}
                />
              ) : null}
            </div>
          </div>
        </div>
      </div>
    </Modal>
  );
}
