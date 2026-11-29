# Estado do MVP — 28/11/2026

Este documento é o panorama atual. Propostas antigas em `docs/` e o SQL de referência em `backend/sql/schema.sql` não substituem o código e as migrations Alembic.

## Entregue

| Área | Estado |
| --- | --- |
| Mobile | Expo SDK 57, React Native, TypeScript, navegação pública/admin, tema e serviços por domínio |
| Backend | FastAPI, SQLAlchemy, PostgreSQL e Alembic até `0006_admin_sessions_uploads` no banco local |
| Nove CRUDs | Gatos, fotos, saúde, parceiros, campanhas, categorias/artigos do Guia, publicações e informações institucionais pela API |
| Conteúdo público | Leitura de itens publicados; rascunhos acessíveis somente à administração |
| Admin | Login com senha derivada por PBKDF2; sessão Bearer de 8 horas, revogável; criação/listagem de contas no terminal |
| Recuperação local | Código `ADMIN_RESET_CODE` configurado no backend; redefinição apenas em desenvolvimento, com revogação de sessões |
| Uploads | Fotos de gatos JPEG/PNG até 8 MiB e 20 milhões de pixels; medicação com até 3 PDF/JPEG/PNG de 10 MiB cada |
| Atendimento | Medicação e adoção enviadas à API local, consultadas e atualizadas pelo admin; adoção disponível só em desenvolvimento |
| Apoio via Pix | Chave informada pela ONG e QR Code estático no frontend; sem processamento de pagamento nem atualização automática dos valores |
| Recursos nativos | Compartilhamento de texto de gatos/campanhas; notificação local de teste no Expo Go |

Os dados do seeder são fictícios e não sobrescrevem edições existentes. O admin tem acesso a todas as rotas privadas em `APP_ENV=development`; papéis específicos ainda não existem.

## Verificação registrada

- Em 28/11, `npm run typecheck`, `npm run test:mocks` e o smoke test Python do backend passaram. O smoke test agora cobre também envio público, leitura admin e mudança de status de adoção, com dados fictícios removidos ao final. `alembic current` confirmou `0006_admin_sessions_uploads (head)` no banco local.
- O export Android passou após a revisão, com as duas variantes do logo no bundle. O payload Pix também foi comparado com o exemplo oficial de BR Code estático do Banco Central.
- O usuário relatou ter testado os CRUDs e os fluxos corrigidos no emulador. A leitura do QR por aplicativo bancário, o download administrativo de anexo no mobile e uma rodada E2E automatizada ainda não foram verificados nesta revisão.
- Os três scripts Node de CRUD administrativo não foram executados nesta revisão; exigem API local e credenciais de admin fictícias de teste.

## Fora do MVP ou incompleto

- Push remoto: Expo Go no Android oferece o teste de notificação local, mas push remoto exige development build e infraestrutura de envio.
- Compartilhamento inclui texto, sem link público/deep link nem foto.
- Preferências de notificação ficam apenas em memória nesta sessão e não controlam o aviso local de teste.
- Download de anexos de medicação existe na API com Bearer, mas não na interface mobile.
- Adoção usa a API local apenas em `APP_ENV=development`; antes de produção, ainda faltam revisão de privacidade e configuração do fluxo de atendimento.
- A chave Pix e o QR Code estático são públicos; não há processamento de pagamentos, atualização automática do total arrecadado, autenticação de produção, papéis, auditoria ou gestão de usuários pelo app.
- O hardening é apenas para testes locais. Antes de dados reais: TLS, rate limit compartilhado, scanner de PDFs, retenção/exclusão, backup, privacidade e teste de segurança.

## Fontes no repositório

- [CRUD_STATUS.md](CRUD_STATUS.md): mapa dos nove CRUDs.
- [ARCHITECTURE.md](ARCHITECTURE.md): fluxo mobile → API → banco.
- [FRONTEND_MAP.md](FRONTEND_MAP.md): telas, serviços e recursos nativos.
- [backend/README.md](../backend/README.md): execução, migrations, login e rotas.
- [frontend/README.md](../frontend/README.md): emulador, uploads e testes.

