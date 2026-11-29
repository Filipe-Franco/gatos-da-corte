# Roadmap incremental — revisão de 28/11/2026

## Concluído no MVP

- Mobile Expo/React Native/TypeScript com navegação pública e admin, tema e estados de carregamento/erro.
- Nove CRUDs completos conectados à FastAPI: gatos, fotos, saúde, parceiros, campanhas, categorias/artigos do Guia, publicações e informações institucionais.
- Conteúdo público limitado a itens publicados; rascunhos visíveis no admin.
- Login admin local, sessão Bearer revogável, rate limit por IP/processo e redefinição com código local.
- Upload de fotos de gatos e anexos de medicação para armazenamento local de teste.
- Formulários de adoção e medicação persistidos pela API local; compartilhamento de texto e notificação local demonstrativa no Expo Go.
- Chave Pix informada pela ONG e QR Code estático nos detalhes de campanha e em “Mais”; valores de campanha continuam demonstrativos.
- Migrations Alembic até `0006_admin_sessions_uploads` no banco local e seeder idempotente de dados fictícios.

## Próximas verificações do MVP

1. Repetir no emulador os fluxos corrigidos de adoção e Pix; conferir leitura do QR em aplicativo bancário e o nome do recebedor antes de divulgação externa.
2. Executar os três scripts Node de CRUD administrativo em banco isolado com credenciais fictícias de teste; hoje a cobertura automatizada desses fluxos ainda é parcial.
3. Revisar textos institucionais, consentimento e privacidade com a ONG; definir retenção e exclusão de pedidos e anexos antes de usar dados reais.
4. Avaliar um teste E2E curto no Android para envio público → leitura admin, foto de Downloads e anexo de medicação.
5. Reduzir as chamadas da lista administrativa de medicamentos: hoje cada pedido dispara uma consulta adicional para metadados dos anexos.

## Depois do MVP

- Adicionar papéis/permissões, auditoria e gestão de usuários, em alinhamento com o backend.
- Preparar TLS, backup, rate limit compartilhado, inspeção antimalware de PDFs e ciclo de vida de anexos.
- Implementar push remoto somente quando houver motivo de produto, development build e infraestrutura de envio.
- Adicionar links públicos/deep links ao compartilhamento quando existir destino oficial publicado.
- Definir com o backend uma fonte atualizável para a chave Pix oficial, hoje constante no frontend, para evitar nova versão do app quando ela mudar.
- Avaliar build Android/iOS e testes E2E antes de distribuição.

O MVP exibe chave Pix oficial e QR Code estático, mas processamento de pagamentos, autenticação de produção e dados pessoais reais continuam fora do escopo. Veja [MVP_STATUS.md](MVP_STATUS.md) para o panorama detalhado.
