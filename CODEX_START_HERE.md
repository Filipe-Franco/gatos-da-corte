# Comece aqui — Gatos da Corte

O V2 é uma implementação React Native/Expo independente do protótipo web. Trabalhe na branch indicada pelo usuário e preserve alterações locais; não faça commit ou push sem pedido explícito.

## Leia antes de editar

1. [AGENTS.md](AGENTS.md): regras de arquitetura e escopo original.
2. [docs/MVP_STATUS.md](docs/MVP_STATUS.md): estado atual e pendências.
3. [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md), [backend/README.md](backend/README.md) e [frontend/README.md](frontend/README.md).

## Arquitetura atual

```text
React Native/Expo → frontend/src/services → FastAPI (/api/v1) → SQLAlchemy → PostgreSQL
```

Os nove CRUDs completos, a adoção e a medicação usam a API local. `frontend/src/mocks` guarda apenas textos legais provisórios e preferências de notificação em memória. Administração usa Bearer em desenvolvimento. Fotos de gatos e anexos de medicação têm upload local. O SQL de `backend/sql/schema.sql` é histórico; migrations Alembic são a fonte para criar/atualizar o banco.

## Validação

Antes de concluir mudanças de código, execute `npm run typecheck` no frontend e os testes de API pertinentes no backend com dados fictícios. Não leia nem publique `.env`, tokens, hashes ou arquivos em `backend/storage`. Confira `git status` e `git diff --check`.
