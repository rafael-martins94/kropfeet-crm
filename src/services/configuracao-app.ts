import { supabase } from "../lib/supabase";

const CHAVE_ETIQUETA_SKU_FONTE_MM = "etiqueta_sku_fonte_mm";

export const configuracaoAppService = {
  /** `null` quando a chave não existe ou o valor não é numérico. */
  obterFonteSkuEtiquetaMm: async (): Promise<number | null> => {
    const { data, error } = await supabase
      .from("configuracao_app")
      .select("valor")
      .eq("chave", CHAVE_ETIQUETA_SKU_FONTE_MM)
      .maybeSingle();
    if (error) throw error;
    const valor = Number(data?.valor);
    return data?.valor && Number.isFinite(valor) ? valor : null;
  },

  salvarFonteSkuEtiquetaMm: async (mm: number): Promise<void> => {
    const { data, error } = await supabase
      .from("configuracao_app")
      .update({ valor: String(mm), atualizado_em: new Date().toISOString() })
      .eq("chave", CHAVE_ETIQUETA_SKU_FONTE_MM)
      .select("chave");
    if (error) throw error;
    if (!data || data.length === 0) {
      throw new Error("Sem permissão para alterar o tamanho da etiqueta.");
    }
  },
};
