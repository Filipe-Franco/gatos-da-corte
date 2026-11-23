# Roadmap incremental — estado em 23/11/2026

## Concluído no MVP

- Mobile Expo/React Native/TypeScript com navegação pública e admin, tema e estados de carregamento/erro.
- Nove CRUDs completos conectados à FastAPI: gatos, fotos, saúde, parceiros, campanhas, categorias/artigos do Guia, publicações e informações institucionais.
- Conteúdo público limitado a itens publicados; rascunhos visíveis no admin.
- Login admin local, sessão Bearer revogável, rate limit por IP/processo e redefinição com código local.
- Upload de fotos de gatos e anexos de medicação para armazenamento local de teste.
- Formulário de medicação persistido pela API; compartilhamento de texto e notificação local demonstrativa no Expo Go.
- Migrations Alembic até `0006_admin_sessions_uploads` no banco local e seeder idempotente de dados fictícios.

## Próximas verificações do MVP

1. Testar no emulador os nove CRUDs, login, foto antes/depois do cadastro, medicação com PDF/JPEG/PNG e mensagens de erro.
2. Executar scripts Node de CRUD administrativo com credenciais fictícias de teste e API local.
3. Revisar textos institucionais e de privacidade com a ONG antes de qualquer demonstração externa.
4. Corrigir os problemas observados no uso real do emulador, sem ampliar o escopo desnecessariamente.

## Depois do MVP

- Integrar adoção à API no mobile, com política de dados e autorização definida.
- Adicionar papéis/permissões, auditoria, gestão de usuários e ciclo de vida de anexos.
- Preparar TLS, backup, rate limit compartilhado, inspeção antimalware de PDFs e revisão de privacidade.
- Implementar push remoto somente quando houver motivo de produto, development build e infraestrutura de envio.
- Adicionar links públicos/deep links ao compartilhamento quando existir destino oficial publicado.
- Avaliar build Android/iOS e testes E2E antes de distribuição.

Pagamentos, Pix público, autenticação de produção e dados pessoais reais estão fora do MVP. Veja [MVP_STATUS.md](MVP_STATUS.md) para o panorama detalhado.
