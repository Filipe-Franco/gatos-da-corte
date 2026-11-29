# Frontend — Gatos da Corte

Aplicativo Expo SDK 57, React Native e TypeScript. Os nove CRUDs completos usam a FastAPI por `src/services/apiClient.ts`. Adoção e medicação também enviam pedidos ao backend local.

O app separa telas em `src/screens`, componentes por domínio em `src/features`, acesso a dados em `src/services`, tipos em `src/types` e tema em `src/theme`. `src/mocks` guarda apenas textos legais provisórios e preferências locais de notificação; os formulários e CRUDs não dependem de mocks para persistir dados.

## Rodar no emulador Android

1. Inicie PostgreSQL e a API conforme [backend/README.md](../backend/README.md).
2. Copie `.env.example` para `.env` e configure `EXPO_PUBLIC_API_BASE_URL=http://10.0.2.2:8000/api/v1`. O endereço `10.0.2.2` aponta do emulador para o host. Expo Web no mesmo computador usa `http://127.0.0.1:8000/api/v1`.
3. Execute `npm ci` e `npm start` nesta pasta; abra o app no Expo Go compatível com SDK 57. Reinicie o Expo se alterar `.env`.

A API local pode escutar em `127.0.0.1:8000` para o emulador Android Studio. Use apenas dados fictícios e mantenha `APP_ENV=development` restrito ao ambiente local.

## Fluxos do app

- **Admin:** conta criada por `.venv/bin/python -m app.db.create_admin` na pasta `backend/`. Login cria sessão Bearer em memória. `Esqueci minha senha` usa `ADMIN_RESET_CODE` do backend para testes locais; consulte o README do backend. O login limita cinco tentativas por IP/minuto e a redefinição, três por IP/15 minutos.
- **Gatos:** no cadastro, o admin pode escolher uma foto JPEG/PNG em Arquivos/Downloads antes de salvar; o arquivo é enviado após a criação. Em gatos existentes, o seletor de arquivos faz upload direto; `Gerenciar fotos` também aceita URL HTTPS. O Android/iOS usa `expo-file-system` para obter um arquivo com permissão de leitura; na Web, usa `expo-document-picker`. O gato precisa estar publicado para a foto ficar pública.
- **Medicamentos:** o botão `Anexar receita ou exame` fica no início do formulário. Aceita até três PDF/JPEG/PNG de 10 MiB cada; o envio cria protocolo real na API local. O admin vê nomes e metadados; o download autenticado ainda não está no mobile.
- **Adoção:** o formulário público envia os dados fictícios à API local; o admin consulta a manifestação completa e atualiza o andamento. A rota de adoção está disponível apenas em `APP_ENV=development`.
- **Conteúdo:** campanhas, Guia, parceiros, publicações e informações institucionais vêm da API. O público vê apenas publicados. Valores de campanhas são demonstrativos; detalhes de campanha e “Como ajudar a ONG” exibem a chave Pix informada pela ONG e um QR Code estático gerado com a dependência já instalada `qrcode-generator`. O app não processa doações nem atualiza os totais automaticamente.
- **Aparência:** as homes pública e administrativa usam o logo completo com fundo transparente e alternância automática entre as versões clara e escura pelo tema.
- **Nativo:** compartilhar gato/campanha abre a folha do Android com texto, sem link público. `Configurações → Testar notificação local` agenda aviso após cerca de cinco segundos. Preferências de campanha/adoção são apenas demonstrativas; push remoto não foi implementado.

## Verificação

`npm run typecheck` valida TypeScript e `npm run test:mocks` verifica, com respostas HTTP simuladas, envio de formulários, leitura administrativa de adoção, payload Pix e privacidade do recibo de medicação. `npx expo export --platform android --output-dir /tmp/gatos-android-export` valida o bundle Android. Com a API e credenciais fictícias em `GDC_TEST_ADMIN_EMAIL` / `GDC_TEST_ADMIN_PASSWORD` no ambiente, use `npm run test:campaign-api`, `npm run test:remaining-cruds-api` e `npm run test:content-api`. Esses três scripts criam e removem registros temporários; não foram executados nesta revisão.

O Expo Go Android do SDK 57 requer o ajuste documentado em [FRONTEND_MAP.md](../docs/FRONTEND_MAP.md) para importar `expo-notifications`. A notificação local e o compartilhamento de gato foram observados no emulador; push remoto requer development build. Não use documentos ou dados pessoais reais neste MVP.

