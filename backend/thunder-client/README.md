# Thunder Client — collections históricas

As collections Postman desta pasta foram criadas em etapas anteriores do backend. **Elas não cobrem todas as rotas do MVP atual e não incluem o fluxo Bearer de login.** Use [backend/README.md](../README.md) e `/docs` da FastAPI local como referência atual para rotas e DTOs.

## Usar as collections em desenvolvimento

1. Inicie PostgreSQL e a API com `APP_ENV=development` em ambiente local.
2. Crie uma conta admin local com `.venv/bin/python -m app.db.create_admin` na pasta `backend/`.
3. Importe `Gatos-da-Corte-parte-1.postman_collection.json` e `Gatos-da-Corte-parte-2.postman_collection.json` pelo menu **Collections → Import**. O arquivo `Gatos-da-Corte.postman_collection.json` é a versão completa de referência.
4. Configure `baseUrl=http://127.0.0.1:8000` para o cliente HTTP no computador. O endereço `10.0.2.2` é apenas para o emulador Android.
5. Faça `POST /api/v1/admin/session` com as credenciais fictícias locais no Swagger ou em uma requisição nova. Adicione `Authorization: Bearer <token>` às requisições `/api/v1/admin/*` da collection. Não salve o token no JSON versionado.
6. Execute primeiro `GET /health`; a resposta atual inclui `status: ok` e o ambiente. Ao testar criação, use IDs/slug únicos e dados fictícios. Remova somente os registros temporários que você criou.

Rotas admin e de atendimento existem só em desenvolvimento. O login é limitado por IP; tentativas repetidas podem responder `429`. Foto e anexo usam multipart e não estão representados por todos os exemplos antigos. Para um teste automatizado atual de autenticação, adoção e uploads, execute `.venv/bin/python -m scripts.verify_security_uploads` após instalar `requirements-dev.txt`.

Não use dados pessoais, receitas reais, tokens ou senhas em collections versionadas.
