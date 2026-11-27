-- Tamanho da fonte do SKU na etiqueta (Brother QL-810W), compartilhado por toda a equipe.
-- Admin já escreve em qualquer chave; a equipe só pode alterar esta.

INSERT INTO public.configuracao_app (chave, valor)
VALUES ('etiqueta_sku_fonte_mm', '10')
ON CONFLICT (chave) DO NOTHING;

DROP POLICY IF EXISTS config_equipe_etiqueta_fonte ON public.configuracao_app;
CREATE POLICY config_equipe_etiqueta_fonte ON public.configuracao_app
  FOR UPDATE TO authenticated
  USING (public.is_equipe_crm() AND chave = 'etiqueta_sku_fonte_mm')
  WITH CHECK (
    public.is_equipe_crm()
    AND chave = 'etiqueta_sku_fonte_mm'
    AND valor ~ '^[0-9]{1,2}(\.[0-9])?$'
  );
