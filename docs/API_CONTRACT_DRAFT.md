# Contrato de API — implementado e pendências

Atualizado em 28/11/2026. O título histórico foi mantido; as rotas abaixo já existem em `/api/v1`, salvo as pendências indicadas. O código e o OpenAPI do backend em desenvolvimento prevalecem sobre este resumo.

## Convenções

- JSON usa `camelCase` na API, com modelos Python/SQL em `snake_case`. IDs de recursos usam UUID, exceto chaves estáveis de informações institucionais.
- Listas usam `limit`/`offset` e resposta com `items`/`total`. Datas seguem ISO e valores monetários são centavos inteiros.
- Conteúdo público retorna apenas registros publicados. Admin inclui rascunhos.
- Em `APP_ENV=development`, rotas `/admin/*` exigem Bearer, exceto `POST /admin/session` e `POST /admin/password-reset`. Fora de desenvolvimento, rotas admin/atendimento respondem 404. O reset requer código configurado apenas no backend.
- Erros seguem FastAPI/Pydantic; há respostas `401` para sessão inválida, `404` para ausência/indisponibilidade, `409` em conflitos e `429` nos limites de tentativa.

## Rotas públicas implementadas

| Área | Rotas | Observações |
| --- | --- | --- |
| Sistema | `GET /health` fora de `/api/v1` | Health check |
| Gatos | `GET /cats`, `GET /cats/{id}` | Somente publicados; filtros de adoção/cuidado |
| Fotos | `GET /media/cats/{name}` | Apenas foto vinculada a gato publicado |
| Parceiros | `GET /partners`, `GET /partners/{id}` | Somente publicados |
| Campanhas | `GET /campaigns`, `GET /campaigns/{id}` | Somente publicadas |
| Guia | `GET /guide/categories`, `GET /guide/articles`, `GET /guide/articles/{id}` | Artigo e categoria precisam estar publicados |
| Publicações | `GET /publications`, `GET /publications/{id}` | Somente publicadas |
| Informações | `GET /info-sections`, `GET /info-sections/{id}` | Somente publicadas |
| Adoção | `POST /adoption-applications` | Disponível só em desenvolvimento; app envia e admin consulta pela API |
| Medicação | `POST /medication-requests` e `POST /medication-requests/with-attachments` | Só em desenvolvimento; multipart usa `payload_json` e até três campos `files` |

## Administração implementada

- `POST /admin/session` cria sessão; `DELETE /admin/session` a revoga; `POST /admin/password-reset` redefine com código local e revoga sessões anteriores.
- CRUD completo: `/admin/cats`, `/admin/cats/{catId}/photos`, `/admin/cats/{catId}/health-records`, `/admin/partners`, `/admin/campaigns`, `/admin/guide/categories`, `/admin/guide/articles`, `/admin/publications` e `/admin/info-sections`. Veja [CRUD_STATUS.md](CRUD_STATUS.md).
- `POST /admin/cats/{catId}/photos/upload` recebe JPEG/PNG; `GET /admin/media/cats/{name}` permite prévia de rascunho com Bearer.
- Adoção: listagem, detalhe, atualização de status e histórico em `/admin/adoption-applications`.
- Medicação: listagem, detalhe e status em `/admin/medication-requests`. Anexos: `GET /admin/medication-requests/{id}/attachments` e `GET /admin/medication-requests/{id}/attachments/{attachmentId}/download`, ambos privados.

## Pendências de contrato

- Papéis e permissões por operação, autenticação de produção, gestão de admins e auditoria.
- Adoção: definir tratamento, retenção e exclusão dos dados antes de uso com pessoas reais.
- Consulta pública por protocolo: exige verificação de identidade, não apenas o número do protocolo.
- Arquivamento, exclusão e retenção de fotos/anexos; download no mobile; scanner antimalware de PDFs.
- Origem oficial de `raisedCents` e eventual fluxo financeiro. A chave Pix pública foi informada para o frontend e não vem do DTO de campanha.
- URL pública/deep link para compartilhar perfis fora do app.

Alterações de schema ou contrato devem ser alinhadas com o responsável pelo backend e a ONG. O MVP usa apenas dados fictícios.
