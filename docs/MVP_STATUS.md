# Estado do MVP — 23/11/2026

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
| Atendimento | Medicação enviada à API e consultada pelo admin; adoção simulada no frontend |
| Recursos nativos | Compartilhamento de texto de gatos/campanhas; notificação local de teste no Expo Go |

Os dados do seeder são fictícios e não sobrescrevem edições existentes. O admin tem acesso a todas as rotas privadas em `APP_ENV=development`; papéis específicos ainda não existem.

## Verificação registrada

- `npm run typecheck` e o smoke test Python de segurança/uploads passaram nesta etapa.
- No emulador Android conectado, o menu nativo de compartilhamento abriu para um gato fictício; o aviso local apareceu na central de notificações após a permissão.
- O fluxo visual completo de CRUDs e uploads após as últimas mudanças de interface ainda depende de conferência manual no emulador.
- Os três scripts Node de CRUD administrativo não foram executados nesta etapa; exigem API local e credenciais de admin de teste.

## Fora do MVP ou incompleto

- Push remoto: Expo Go no Android oferece o teste de notificação local, mas push remoto exige development build e infraestrutura de envio.
- Compartilhamento inclui texto, sem link público/deep link nem foto.
- Preferências de notificação ficam apenas em memória nesta sessão e não controlam o aviso local de teste.
- Download de anexos de medicação existe na API com Bearer, mas não na interface mobile.
- Adoção não persiste pela API no app. Fluxo administrativo de adoção continua demonstrativo.
- Não há pagamentos, Pix público, autenticação de produção, papéis, auditoria ou gestão de usuários pelo app.
- O hardening é apenas para testes locais. Antes de dados reais: TLS, rate limit compartilhado, scanner de PDFs, retenção/exclusão, backup, privacidade e teste de segurança.

## Fontes no repositório

- [CRUD_STATUS.md](CRUD_STATUS.md): mapa dos nove CRUDs.
- [ARCHITECTURE.md](ARCHITECTURE.md): fluxo mobile → API → banco.
- [FRONTEND_MAP.md](FRONTEND_MAP.md): telas, serviços e recursos nativos.
- [backend/README.md](../backend/README.md): execução, migrations, login e rotas.
- [frontend/README.md](../frontend/README.md): emulador, uploads e testes.

