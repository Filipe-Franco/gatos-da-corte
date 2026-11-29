# Área administrativa mobile — visão atual

Atualizado em 28/11/2026. A gestão está no próprio app React Native, em navegação separada. O acesso exige conta local criada no backend e sessão Bearer; o app mantém o token somente em memória. O primeiro administrador é criado pelo terminal, não pela tela de login.

## Recursos

| Área | Estado no MVP |
| --- | --- |
| Acesso | Login, logout e redefinição local com `ADMIN_RESET_CODE`; rate limit básico por IP/processo |
| Painel | Resumo e atalhos administrativos |
| Gatos | Lista, cadastro/edição, publicação, fotos e registros de saúde pela API |
| Fotos | JPEG/PNG do dispositivo com upload local, ou URL HTTPS; capa e remoção |
| Campanhas | CRUD pela API; valores e Pix do seed são fictícios; o frontend mostra a chave oficial da ONG e QR Code estático sem processar pagamento |
| Guia | CRUD de categorias e artigos, com rascunhos/publicação |
| Parceiros | CRUD e links sociais pela API |
| Publicações | CRUD de avisos, com visibilidade rascunho/publicado |
| Informações | CRUD das seções `help`, `about`, `contact` e `privacy` |
| Medicação | Lista, detalhe, andamento e nomes de anexos reais do backend local |
| Adoção | Envio público, lista, detalhe e andamento pela API local |

As listas públicas omitem rascunhos. Artigo só é público se artigo e categoria estiverem publicados. Dados de saúde e anexos de medicação não aparecem publicamente.

## Segurança e limites

A API autoriza qualquer admin ativo em todas as rotas privadas de desenvolvimento; ainda não há papéis ou permissões por operação. A sessão dura oito horas e pode ser revogada. Redefinir a senha com o código local encerra sessões anteriores. O código fica apenas em `backend/.env` e o mecanismo não deve ser usado em produção.

O armazenamento de fotos/anexos é local e não é backup. Download autenticado de receita existe na API, mas não na interface mobile. Gestão de usuários, auditoria, política de retenção, TLS e revisão de privacidade são etapas posteriores. Use apenas dados fictícios. Veja [MVP_STATUS.md](MVP_STATUS.md) e [backend/README.md](../backend/README.md).
