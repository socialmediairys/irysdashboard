-- IRYS SM: impede vínculos entre tarefas e conteúdos de organizações ou clientes diferentes.
-- Aditiva e sem alteração dos registros históricos. Tarefas sem conteúdo permanecem válidas.
CREATE OR REPLACE FUNCTION private.validar_vinculo_tarefa_conteudo()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public, pg_temp
AS $$
DECLARE
  v_org uuid;
  v_cliente uuid;
BEGIN
  IF NEW.conteudo_id IS NULL THEN
    RETURN NEW;
  END IF;

  SELECT org_id, cliente_id INTO v_org, v_cliente
  FROM public.conteudos
  WHERE id = NEW.conteudo_id;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Conteúdo vinculado não encontrado';
  END IF;
  IF NEW.org_id IS NULL OR NEW.org_id IS DISTINCT FROM v_org THEN
    RAISE EXCEPTION 'Tarefa e conteúdo devem pertencer à mesma organização';
  END IF;
  IF NEW.cliente_id IS DISTINCT FROM v_cliente THEN
    RAISE EXCEPTION 'Tarefa e conteúdo devem pertencer ao mesmo cliente';
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS validar_vinculo_tarefa_conteudo ON public.tarefas;
CREATE TRIGGER validar_vinculo_tarefa_conteudo
BEFORE INSERT OR UPDATE OF conteudo_id, cliente_id, org_id
ON public.tarefas
FOR EACH ROW
EXECUTE FUNCTION private.validar_vinculo_tarefa_conteudo();

COMMENT ON FUNCTION private.validar_vinculo_tarefa_conteudo() IS
  'Valida integridade de vínculo opcional tarefas.conteudo_id sem modificar fluxo editorial.';
