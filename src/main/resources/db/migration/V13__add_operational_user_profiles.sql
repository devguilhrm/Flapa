-- Perfil operacional declaratório; não substitui autenticação ou papéis do emissor JWT.
-- Separado de usuario para preservar o contrato de provisionamento existente.
CREATE TABLE usuario_perfil_operacional (
    usuario_id uuid PRIMARY KEY REFERENCES usuario(id),
    perfil varchar(20) NOT NULL CHECK (perfil IN ('administrador', 'tecnico'))
);
-- Usuários existentes sem perfil explícito são apresentados como técnicos no diretório MVP.
