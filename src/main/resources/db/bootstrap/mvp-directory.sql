-- Preparação explícita de homologação: sem equipamentos, inspeções ou métricas fictícias.
INSERT INTO usuario (id, identidade_externa, nome, ativo) VALUES
('00000000-0000-0000-0000-000000000501', 'mvp-manager', 'Gestor MVP', true),
('00000000-0000-0000-0000-000000000502', 'mvp-technician', 'Técnico MVP', true)
ON CONFLICT (id) DO NOTHING;
INSERT INTO frente_trabalho (id, codigo, nome) VALUES
('00000000-0000-0000-0000-000000000503', 'MVP', 'Frente MVP')
ON CONFLICT (id) DO NOTHING;
INSERT INTO usuario_frente (usuario_id, frente_trabalho_id) VALUES
('00000000-0000-0000-0000-000000000501', '00000000-0000-0000-0000-000000000503'),
('00000000-0000-0000-0000-000000000502', '00000000-0000-0000-0000-000000000503')
ON CONFLICT DO NOTHING;
INSERT INTO usuario_perfil_operacional (usuario_id, perfil) VALUES
('00000000-0000-0000-0000-000000000501', 'administrador'),
('00000000-0000-0000-0000-000000000502', 'tecnico')
ON CONFLICT (usuario_id) DO NOTHING;
