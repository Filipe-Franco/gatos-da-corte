# Gatos da Corte — MVP mobile e API local

Aplicativo demonstrativo da ONG Gatos da Corte. O mobile usa React Native, TypeScript e Expo SDK 57; o backend usa FastAPI, SQLAlchemy, Alembic e PostgreSQL. O app acessa o banco somente pela API.

## Estado atual

- Nove CRUDs completos ligados à API: gatos, fotos, saúde, parceiros, campanhas, categorias e artigos do Guia, publicações e informações institucionais. Veja [docs/CRUD_STATUS.md](docs/CRUD_STATUS.md).
- Administração local com login, sessão Bearer revogável e redefinição de senha de **teste** mediante código configurado no backend. O cadastro do primeiro admin é feito no terminal.
- Upload de fotos de gatos (JPEG/PNG) e de anexos de medicação (PDF/JPEG/PNG) para armazenamento local no backend. Use apenas arquivos e dados fictícios.
- Solicitações de medicação e manifestações de adoção enviadas à API local; o admin consulta ambas.
- Compartilhamento nativo de texto de gatos/campanhas e notificação **local** de teste no Expo Go. Não há push remoto.
- Conteúdo público mostra apenas itens publicados. Campanhas exibem valores demonstrativos e a chave Pix oficial da ONG com QR Code estático; o app não processa doações nem atualiza os totais automaticamente.

Este é um MVP funcional para testes locais, com dados fictícios. O usuário relatou ter conferido os CRUDs e os formulários no emulador; as verificações automatizadas e as pendências estão em [docs/MVP_STATUS.md](docs/MVP_STATUS.md). As [capturas de outubro](imgs_app/README.md) são referências históricas da interface e podem diferir do MVP atual.

## Começar no computador

1. Configure PostgreSQL e copie `backend/.env.example` para `backend/.env`. Ajuste `DATABASE_URL` e mantenha `APP_ENV=development` só no ambiente local.
2. Em `backend/`, instale as dependências, aplique as migrations e, se quiser, insira os exemplos fictícios:

   ```bash
   .venv/bin/python -m pip install -r requirements.txt
   .venv/bin/python -m alembic upgrade head
   .venv/bin/python -m app.db.seed
   .venv/bin/python -m app.db.create_admin
   .venv/bin/python -m uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
   ```

   Se ainda não existir `backend/.venv`, crie-o com `python -m venv backend/.venv` a partir da raiz do repositório. Neste checkout, o executável existe mesmo sem script de ativação.
3. Copie `frontend/.env.example` para `frontend/.env`. Para o emulador Android, use `EXPO_PUBLIC_API_BASE_URL=http://10.0.2.2:8000/api/v1`; para Expo Web no host, use `http://127.0.0.1:8000/api/v1`.
4. Em `frontend/`, execute `npm ci` e `npm start`. Reinicie o Expo depois de mudar o `.env`.

Detalhes: [backend/README.md](backend/README.md) e [frontend/README.md](frontend/README.md).

## Validar

- Frontend: `cd frontend && npm run typecheck && npm run test:mocks`.
- Backend: `cd backend && .venv/bin/python -m pip install -r requirements-dev.txt` e `.venv/bin/python -m scripts.verify_security_uploads`, com PostgreSQL local e migrations aplicadas. O teste cria e remove registros fictícios.
- Os scripts `test:campaign-api`, `test:remaining-cruds-api` e `test:content-api` exigem a API local e credenciais de admin de teste no ambiente. Eles criam e removem dados fictícios temporários.
- Para conferir o bundle Android: `cd frontend && npx expo export --platform android --output-dir /tmp/gatos-android-export`. Isso valida o empacotamento, sem substituir o teste visual no emulador.

## Próximas melhorias

Prioridades: política de privacidade e retenção/exclusão de dados e anexos; autenticação e permissões para produção; TLS, backup e limites de requisição compartilhados; testes automatizados dos fluxos completos em ambiente isolado. Veja o [roadmap](docs/ROADMAP.md). Alterações de schema exigem alinhamento com o responsável pelo backend.

## Limites do MVP

Não usar dados pessoais ou documentos reais. Faltam TLS, papéis/permissões por operação, auditoria, política de retenção e exclusão de anexos, inspeção antimalware de PDFs e revisão jurídica/privacidade. O modo `development` e HTTP local não devem ser publicados em rede aberta. Nenhuma senha, token ou arquivo de `backend/storage/` deve ser versionado.
