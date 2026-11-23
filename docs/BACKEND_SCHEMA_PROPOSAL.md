# Mapa de schema e propostas futuras

Atualizado em 23/11/2026. Este arquivo começou como proposta. Hoje o schema **efetivo** vem das migrations Alembic `0001` a `0006`; `backend/sql/schema.sql` é referência histórica e não deve ser aplicado por cima de um banco migrado. Alterações futuras exigem discussão com o responsável pelo backend.

## Tabelas existentes

| Grupo | Tabelas |
| --- | --- |
| Gatos | `cats`, `cat_photos`, `cat_health_records` |
| Atendimento | `adoption_applications`, `adoption_application_status_history`, `medication_requests`, `medication_attachments` |
| Conteúdo | `campaigns`, `guide_categories`, `guide_articles`, `partners`, `partner_socials`, `publications`, `info_sections` |
| Acesso | `admins`, `admin_sessions` |

`0003` alterou a exclusão de gatos para cascata sobre manifestações de adoção vinculadas. `0004` acrescentou histórico e medicação; `0005`, publicações e informações; `0006`, sessões e metadados de anexos. Fotos e anexos são arquivos no `backend/storage/`; o banco guarda referências/metadados. A URL local `file://` do emulador nunca é persistida como foto pública.

## Invariantes atuais

- O admin ativo pode acessar rotas privadas em desenvolvimento mediante sessão válida; o token é armazenado como hash e pode ser revogado.
- Gatos, campanhas, categorias/artigos, parceiros, publicações e informações controlam a visibilidade pública.
- Artigo público exige categoria publicada; categoria com artigo vinculado não pode ser removida.
- `daysRemaining` é derivado de `endsOn` no mobile; não é coluna.
- `raised_cents` e `pix_key` não significam pagamento processado pelo app. Dados do seed são fictícios.
- Receitas/exames ficam fora das rotas públicas, com acesso via Bearer.

## Propostas ainda pendentes

- Papéis/permissões de administrador e gestão de contas.
- `audit_events` para operações sensíveis, especialmente status e acesso a anexos.
- Política de retenção, exclusão e backup dos arquivos, com eventual armazenamento externo.
- Regras definitivas para publicação, arquivamento, anonimização e consulta de protocolos.

Nenhuma dessas propostas autoriza alterar o schema sem alinhamento. Veja [MVP_STATUS.md](MVP_STATUS.md) e [backend/README.md](../backend/README.md).
