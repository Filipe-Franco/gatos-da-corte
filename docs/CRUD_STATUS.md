# CRUDs do backend — 28/11/2026

Os nove recursos abaixo têm CRUD completo na FastAPI e uso pelo frontend. O schema é mapeado pelo SQLAlchemy e criado pelas migrations Alembic; não execute `create_all` nem o SQL de referência separadamente.

| Recurso | Tabela | Prefixo administrativo | Seeder fictício |
| --- | --- | --- | ---: |
| Gatos | `cats` | `/api/v1/admin/cats` | 4 |
| Fotos de gatos | `cat_photos` | `/api/v1/admin/cats/{catId}/photos` | 4 |
| Saúde de gatos | `cat_health_records` | `/api/v1/admin/cats/{catId}/health-records` | 4 |
| Parceiros | `partners` | `/api/v1/admin/partners` | 4 |
| Campanhas | `campaigns` | `/api/v1/admin/campaigns` | 4 |
| Categorias do Guia | `guide_categories` | `/api/v1/admin/guide/categories` | 4 |
| Artigos do Guia | `guide_articles` | `/api/v1/admin/guide/articles` | 4 |
| Publicações | `publications` | `/api/v1/admin/publications` | 4 |
| Informações institucionais | `info_sections` | `/api/v1/admin/info-sections` | 4 |

`partner_socials` recebe quatro links demonstrativos. O seeder usa IDs/chaves estáveis e preserva registros já editados. Adoção e medicação têm envio, leitura administrativa e atualização de status, mas não CRUD completo; não recebem os quatro exemplos do seeder.

As rotas admin exigem sessão Bearer em `APP_ENV=development`. Fotos de gatos têm upload JPEG/PNG local; medicação aceita até três anexos PDF/JPEG/PNG. Conteúdo público mostra somente publicado, inclusive artigos cuja categoria também esteja publicada. `daysRemaining` de campanha é derivado de `endsOn`. O campo `pixKey` da campanha não aparece na API pública; o frontend exibe separadamente a chave oficial da ONG com QR Code estático.

Adoção e medicação usam a API local para envio e gestão administrativa; a rota de adoção está disponível só em desenvolvimento. O download de anexos de medicação permanece disponível só na API. Os textos de informações institucionais, especialmente privacidade, são provisórios. Use apenas dados e documentos fictícios. Veja [MVP_STATUS.md](MVP_STATUS.md).

