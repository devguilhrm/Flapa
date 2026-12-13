-- Contexto escolhido na programação; reservas anteriores permanecem sem versão de
-- checklist até escolha explícita. Nenhum formulário/operador fictício é retroagido.
ALTER TABLE agendamento_ordem_servico ADD COLUMN versao_checklist_id uuid REFERENCES versao_checklist(id);
ALTER TABLE agendamento_ordem_servico ADD COLUMN operador varchar(160) NOT NULL DEFAULT '';
ALTER TABLE agendamento_ordem_servico ADD COLUMN nao_conformidade_id uuid REFERENCES nao_conformidade(id);
