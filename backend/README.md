# Backend — Gatos da Corte

API REST em FastAPI, SQLAlchemy e PostgreSQL. O aplicativo mobile deve acessar os dados pela API; não se conecta diretamente ao banco.

## Mapa do código

O arquivo [`backend.map`](backend.map) resume os módulos, o fluxo de uma requisição e os domínios da API.

```text
app/
  main.py                 criação da aplicação FastAPI
  api/                    registro de rotas e validação HTTP
  controllers/            tradução entre HTTP, schemas e services
  services/               regras de negócio e consultas SQLAlchemy
  schemas/                DTOs Pydantic de entrada e saída
  models/                 entidades SQLAlchemy e enums
  db/                     engine, sessão e dados de demonstração
app/core/                 configuração por ambiente
alembic/                  configuração e histórico de migrations
sql/                      schema SQL de referência da baseline
thunder-client/           collections Postman importáveis pelo Thunder Client
```

Fluxo normal: `api → controller → service → model/database`; a resposta percorre o caminho de volta por schemas Pydantic. Controllers não devem concentrar SQL ou regras de negócio.

## Configuração local

Requisitos: Python compatível com as dependências em `requirements.txt` e PostgreSQL.

Na pasta `backend/`, crie o ambiente e instale as dependências:

```powershell
python -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install -r requirements.txt
```

No macOS/Linux, um ambiente virtual criado normalmente pode ser ativado com `source .venv/bin/activate`. O ambiente virtual deste checkout foi montado sem esse script; execute os comandos com `.venv/bin/python` diretamente. Copie `.env.example` para `.env` e ajuste `DATABASE_URL` para o banco local. Não versione nem compartilhe `.env` ou credenciais. `APP_ENV=development` habilita os fluxos locais, mas as rotas administrativas exigem sessão.

Antes de entrar na área administrativa, aplique as migrations e crie uma conta local com `.venv/bin/python -m app.db.create_admin`. A senha é solicitada interativamente. Não há autocadastro de administrador no app. O login entrega token temporário (8 horas), mantido apenas na memória do aplicativo; sair revoga o token. No Swagger, use `POST /api/v1/admin/session` e envie `Authorization: Bearer <token>` nas chamadas administrativas.

Para verificar quais contas existem, use `.venv/bin/python -m app.db.list_admins`; o comando mostra apenas e-mail e estado ativo/inativo. Para criar uma conta de teste ou trocar sua senha pelo terminal, execute `.venv/bin/python -m app.db.create_admin`. Não há credenciais de administrador no `.env`.

O login limita cada IP a cinco tentativas por minuto. A tela "Esqueci minha senha" oferece redefinição local em `APP_ENV=development`: gere um código aleatório forte (por exemplo, com `.venv/bin/python -c 'import secrets; print(secrets.token_urlsafe(32))'`), configure `ADMIN_RESET_CODE` em `backend/.env` e reinicie a API. Informe na tela o e-mail, esse código e a nova senha de pelo menos 12 caracteres. O código fica apenas no backend, nunca no app ou no repositório. A API limita a redefinição a três tentativas por IP a cada 15 minutos, responde de forma igual para e-mail inexistente e encerra as sessões anteriores após uma redefinição válida. Sem código configurado, a função responde `503`. Esse mecanismo é apenas para testes locais; não é um fluxo de recuperação de conta para produção.

Inicie a API localmente:

```bash
.venv/bin/python -m uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
```

- Health check: `GET http://127.0.0.1:8000/health`
- OpenAPI/Swagger: `http://127.0.0.1:8000/docs`
- Prefixo das rotas versionadas: `/api/v1`

## Banco e migrations

Execute os comandos a partir de `backend/`, com o ambiente virtual ativado:

```bash
alembic current
alembic history
alembic upgrade head
```

Em um banco novo, `alembic upgrade head` aplica a baseline e as migrations seguintes. Se o banco já recebeu `sql/schema.sql`, confira que ele corresponde à baseline antes de registrá-lo com `alembic stamp 0001_initial_schema`; depois aplique as revisions posteriores com `alembic upgrade head`. `stamp` só registra uma revisão: não cria nem valida as tabelas.

Histórico de schema:

| Revision | Conteúdo |
| --- | --- |
| `0001_initial_schema` | Schema inicial de gatos, adoções, campanhas e Guia do Felino, entre outras tabelas base. |
| `0002_partners` | Parceiros, links sociais e enums correspondentes. |
| `0003_cat_delete_cascade` | Exclusão de gatos também exclui solicitações de adoção vinculadas. |
| `0004_adoption_history_medications` | Histórico de status de adoção e tabela/enums de pedidos de medicação. |
| `0005_publications_info_sections` | Publicações e seções de informações institucionais. |
| `0006_admin_sessions_uploads` | Sessões administrativas e metadados de anexos de medicação. |

Confira com o responsável pelo backend as alterações de schema antes de aplicá-las. A existência de uma migration no repositório não significa que ela já foi aplicada ao banco. O banco local usado nesta etapa estava em `0006_admin_sessions_uploads`; outros bancos devem ser verificados com `alembic current`.

Não há criação automática de tabelas ao iniciar a aplicação. O seeder opcional é `python -m app.db.seed`; execute-o apenas em banco local após as migrations. Ele insere, se ainda não existirem, quatro registros fictícios para cada CRUD completo: gatos, fotos, registros de saúde, parceiros, campanhas, categorias e artigos do Guia, publicações e informações institucionais. As IDs ou chaves são estáveis e uma nova execução preserva edições feitas nos registros existentes.

## Rotas

As listas aceitam `limit` e `offset`, salvo indicação contrária. Rotas administrativas e fluxos de atendimento respondem 404 fora de `APP_ENV=development`. Em desenvolvimento, rotas administrativas exigem sessão Bearer, exceto `POST /api/v1/admin/session` e `POST /api/v1/admin/password-reset`; esta última requer o código de recuperação local. Não exponha esse modo em rede pública.

### Gatos

- Público: `GET /api/v1/cats` e `GET /api/v1/cats/{catId}`. A listagem mostra apenas gatos publicados e aceita `adoptionStatus` e `careStatus` como filtros.
- Administração local: `GET|POST /api/v1/admin/cats` e `GET|PATCH|PUT|DELETE /api/v1/admin/cats/{catId}`.
- `PATCH` altera somente os campos enviados; `PUT` substitui os campos do recurso usando os defaults do schema para omissões.

### Fotos e saúde

- Fotos: `GET|POST /api/v1/admin/cats/{catId}/photos` e `GET|PATCH|PUT|DELETE /api/v1/admin/cats/{catId}/photos/{photoId}`.
- Saúde: `GET|POST /api/v1/admin/cats/{catId}/health-records` e `GET|PATCH|PUT|DELETE /api/v1/admin/cats/{catId}/health-records/{recordId}`.
- `POST /api/v1/admin/cats/{catId}/photos/upload` aceita JPEG ou PNG de até 8 MB e 20 milhões de pixels. A API reprocessa em JPEG e remove metadados. O arquivo fica em `storage/cats` e a URL pública só funciona para gato publicado. Registros de saúde são privados.

### Parceiros

- Público: `GET /api/v1/partners` e `GET /api/v1/partners/{partnerId}`; somente publicados. A listagem aceita filtro `category`.
- Administração local: `GET|POST /api/v1/admin/partners` e `GET|PATCH|PUT|DELETE /api/v1/admin/partners/{partnerId}`.

### Campanhas

- Público: `GET /api/v1/campaigns` e `GET /api/v1/campaigns/{campaignId}`; somente campanhas publicadas.
- Administração local: `GET|POST /api/v1/admin/campaigns` e `GET|PATCH|PUT|DELETE /api/v1/admin/campaigns/{campaignId}`.
- A API armazena `raisedCents` e `pixKey` para a administração local; o DTO público omite `pixKey`. O frontend usa a chave oficial informada pela ONG para exibir um QR Code estático, independente do campo administrativo `pixKey`. Os totais arrecadados continuam demonstrativos e não são atualizados por doações.

### Guia do Felino

- Público: `GET /api/v1/guide/categories`, `GET /api/v1/guide/articles` e `GET /api/v1/guide/articles/{articleId}`. Artigos públicos precisam estar publicados e pertencer a uma categoria publicada. A listagem aceita `categoryId`.
- Administração local: CRUD completo com `GET|POST /api/v1/admin/guide/categories`, `GET|PATCH|PUT|DELETE /api/v1/admin/guide/categories/{categoryId}`, `GET|POST /api/v1/admin/guide/articles` e `GET|PATCH|PUT|DELETE /api/v1/admin/guide/articles/{articleId}`.
- Categoria não pode ser excluída enquanto houver artigos vinculados (409). Reassocie ou exclua os artigos antes. Slugs usam letras minúsculas, números e hífens.

### Publicações e informações institucionais

- Publicações: `GET /api/v1/publications` e `GET /api/v1/publications/{id}` retornam apenas publicadas. `GET|POST /api/v1/admin/publications` e `GET|PATCH|PUT|DELETE /api/v1/admin/publications/{id}` fazem o CRUD local, inclusive rascunhos.
- Informações: `GET /api/v1/info-sections` e `GET /api/v1/info-sections/{id}` retornam apenas seções publicadas. `GET|POST /api/v1/admin/info-sections` e `GET|PATCH|PUT|DELETE /api/v1/admin/info-sections/{id}` fazem o CRUD local. A chave `id` é estável; `PUT` exige que o ID do corpo corresponda ao caminho.
- O seeder insere quatro exemplos fictícios de cada recurso sem sobrescrever edições existentes. As seções iniciais são `help`, `about`, `contact` e `privacy`; o texto de privacidade é provisório.

### Adoção

- Envio: `POST /api/v1/adoption-applications`. No estado atual, essa rota também está restrita a `APP_ENV=development`. Exige consentimento, telefone brasileiro válido e gato publicado com status `available`.
- Administração local: `GET /api/v1/admin/adoption-applications`, `GET /api/v1/admin/adoption-applications/{applicationId}`, `PATCH /api/v1/admin/adoption-applications/{applicationId}/status` e `GET /api/v1/admin/adoption-applications/{applicationId}/history`.
- Status tem transições permitidas; status finais não podem ser reabertos. Não há PUT ou DELETE de solicitações. A consulta pública por protocolo não está habilitada.

### Pedidos de medicação

- Envio: `POST /api/v1/medication-requests` (JSON) ou `POST /api/v1/medication-requests/with-attachments` (multipart com `payload_json` e até três campos `files`). Apenas em `APP_ENV=development`. Exige consentimento, contato e detalhe do pedido. Cada anexo pode ter até 10 MB e deve ser PDF, JPEG ou PNG válido. Imagens são reprocessadas em JPEG. Arquivos ficam em `storage/medications`, fora das rotas públicas.
- Administração local: `GET /api/v1/admin/medication-requests`, `GET /api/v1/admin/medication-requests/{requestId}` e `PATCH /api/v1/admin/medication-requests/{requestId}/status`.
- `GET /api/v1/admin/medication-requests/{requestId}/attachments` lista metadados; `GET /api/v1/admin/medication-requests/{requestId}/attachments/{attachmentId}/download` exige sessão e baixa o arquivo sem cache.
- Não há PUT ou DELETE de pedidos. A tabela e os enums dependem da migration 0004.

## Collections Thunder Client

As collections em `thunder-client/` são exemplos históricos: não incluem login Bearer nem os uploads recentes. Para usá-las, importe pelo menu **Collections → Import** e configure a autenticação das rotas admin; confira os endpoints atuais no Swagger. As duas partes foram divididas no limite de pastas para manter menos de 50 requisições por collection:

- `Gatos-da-Corte-parte-1.postman_collection.json`
- `Gatos-da-Corte-parte-2.postman_collection.json`

`Gatos-da-Corte.postman_collection.json` contém a collection completa de referência. Use os exemplos em banco local; fluxos vinculados exigem criar primeiro os recursos pai e copiar os IDs retornados para as variáveis.

## Limites atuais

- Os nove CRUDs completos usam a API. Adoção, medicação e login administrativo também usam a API local em desenvolvimento. O smoke test `scripts.verify_security_uploads` cobre autenticação, recuperação local, upload de foto, envio/leitura/status de adoção, anexo privado de medicação e logout com registros fictícios temporários.
- Compartilhamento de gatos/campanhas envia apenas texto; o botão de notificação do app agenda um aviso local no Expo Go. Não há push remoto nem link público para abrir um perfil compartilhado.
- O hardening é básico para teste local: senha derivada por PBKDF2, sessão revogável, limite de tentativas por processo/IP, limites de corpo e arquivo, DTOs estritos, cabeçalhos de segurança e acesso privado a anexos. Para o smoke test, instale `requirements-dev.txt` e execute `.venv/bin/python -m scripts.verify_security_uploads`; ele remove seus dados fictícios ao final.
- Ainda faltam TLS, rate limit compartilhado entre instâncias, verificação antimalware de PDFs, política de retenção/exclusão de anexos, gestão de usuários e papéis, auditoria e revisão de privacidade antes de qualquer uso com dados reais. O armazenamento local não é backup. Não exponha `APP_ENV=development` em rede pública.
