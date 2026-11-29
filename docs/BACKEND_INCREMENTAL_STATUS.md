# Histórico da entrega incremental do backend

Este documento é um registro histórico da etapa de 12/11/2026. Para o estado atual, consulte [MVP_STATUS.md](MVP_STATUS.md), [CRUD_STATUS.md](CRUD_STATUS.md) e [backend/README.md](../backend/README.md).

## Evolução desde aquela etapa

- `0004` acrescentou histórico de adoção e medicação.
- `0005` acrescentou publicações e informações institucionais.
- `0006` acrescentou sessões administrativas e metadados dos anexos de medicação.
- Os nove CRUDs completos estão ligados ao mobile pela API.
- As rotas admin exigem Bearer em desenvolvimento; não são mais abertas sem autenticação.
- Fotos têm upload JPEG/PNG; medicação aceita até três anexos PDF/JPEG/PNG no backend local.
- Após esta etapa histórica, o formulário público e a lista administrativa de adoção foram ligados à API local.

## Status de atendimento no backend

`submitted → under_review|cancelled`; `under_review → needs_information|approved|rejected|cancelled`; `needs_information → under_review|approved|rejected|cancelled`; `approved → completed|cancelled`. Rejeitada, concluída e cancelada são finais.

O backend continua restrito a testes locais com dados fictícios. Não exponha `APP_ENV=development` em rede pública.
