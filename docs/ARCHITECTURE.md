# Arquitetura — Gatos da Corte MVP

Atualizado em 28/11/2026. O app mobile acessa dados por serviços TypeScript; a FastAPI faz validação, regras de negócio e acesso ao PostgreSQL.

```text
React Native / Expo → src/services/apiClient.ts → FastAPI /api/v1 → SQLAlchemy → PostgreSQL
                                            ↘ uploads locais em backend/storage/
```

## Frontend

- `src/navigation`: rotas e parâmetros tipados, incluindo navegação pública e administrativa.
- `src/screens` e `src/features`: telas e componentes por domínio.
- `src/theme`: cores, espaçamento e tipografia.
- `src/services`: único ponto de acesso à API ou a mocks restantes.
- `src/mocks`: textos legais provisórios e preferências locais de notificação.
- `src/types`: tipos do domínio e da navegação.

Os nove CRUDs completos, adoção, medicação, upload de fotos e login admin usam a API local. A chave Pix oficial informada pela ONG fica no frontend e gera um QR Code estático; o campo administrativo `pixKey` não é publicado pela API. Veja [FRONTEND_MAP.md](FRONTEND_MAP.md).

## Backend e banco

O fluxo normal é `api → controller → service → model/banco`. O esquema efetivo é criado por Alembic (`0001` a `0006` no banco local); `backend/sql/schema.sql` é apenas uma referência histórica. As tabelas incluem gatos, fotos, saúde, parceiros, campanhas, Guia, publicações, informações institucionais, adoções, medicação, sessões admin e metadados de anexos. Veja [CRUD_STATUS.md](CRUD_STATUS.md) e [backend/README.md](../backend/README.md).

`APP_ENV=development` habilita rotas administrativas e de atendimento locais. Toda rota `/api/v1/admin/*` exige sessão Bearer válida, exceto login e redefinição de senha com código local. A autorização atual só distingue admin ativo de público; não há papéis por recurso. Fora de desenvolvimento, essas rotas não ficam disponíveis.

Fotos e anexos são armazenados em `backend/storage/`, ignorado pelo Git. Fotos de gatos publicados podem ser servidas publicamente; fotos de rascunhos e anexos exigem sessão admin. O app nunca acessa PostgreSQL diretamente.

## Limites

O MVP é para dados fictícios e teste local. Push remoto, processamento de pagamentos, download mobile de anexos, papéis, auditoria, retenção/exclusão e preparação para produção estão pendentes. Alterações de schema devem ser alinhadas com o responsável pelo backend. Veja [MVP_STATUS.md](MVP_STATUS.md).
