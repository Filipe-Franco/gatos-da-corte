# Frontend — Gatos da Corte

Aplicativo Expo SDK 57, React Native e TypeScript. Os nove CRUDs completos usam a FastAPI por `src/services/apiClient.ts`. Adoção ainda é simulada; medicação envia pedido e anexos ao backend local.

## Rodar no emulador Android

1. Inicie PostgreSQL e a API conforme [backend/README.md](../backend/README.md).
2. Copie `.env.example` para `.env` e configure `EXPO_PUBLIC_API_BASE_URL=http://10.0.2.2:8000/api/v1`. O endereço `10.0.2.2` aponta do emulador para o host. Expo Web no mesmo computador usa `http://127.0.0.1:8000/api/v1`.
3. Execute `npm ci` e `npm start` nesta pasta; abra o app no Expo Go compatível com SDK 57. Reinicie o Expo se alterar `.env`.

A API local pode escutar em `127.0.0.1:8000` para o emulador Android Studio. Use apenas dados fictícios e mantenha `APP_ENV=development` restrito ao ambiente local.

## Fluxos do app

- **Admin:** conta criada por `.venv/bin/python -m app.db.create_admin` na pasta `backend/`. Login cria sessão Bearer em memória. `Esqueci minha senha` usa `ADMIN_RESET_CODE` do backend para testes locais; consulte o README do backend. O login limita cinco tentativas por IP/minuto e a redefinição, três por IP/15 minutos.
- **Gatos:** no cadastro, o admin pode escolher uma foto antes de salvar; o arquivo é enviado após a criação. Em gatos existentes, `Enviar foto do dispositivo` faz upload direto; `Gerenciar fotos` também aceita JPEG/PNG ou URL HTTPS. O gato precisa estar publicado para a foto ficar pública.
- **Medicamentos:** o botão `Anexar receita ou exame` fica no início do formulário. Aceita até três PDF/JPEG/PNG de 10 MiB cada; o envio cria protocolo real na API local. O admin vê nomes e metadados; o download autenticado ainda não está no mobile.
- **Adoção:** formulário e acompanhamento administrativo permanecem demonstrativos no mobile.
- **Conteúdo:** campanhas, Guia, parceiros, publicações e informações institucionais vêm da API. O público vê apenas publicados. Valores de campanhas são demonstrativos; o app não mostra Pix público nem cobra pagamentos.
- **Nativo:** compartilhar gato/campanha abre a folha do Android com texto, sem link público. `Configurações → Testar notificação local` agenda aviso após cerca de cinco segundos. Preferências de campanha/adoção são apenas demonstrativas; push remoto não foi implementado.

## Verificação

`npm run typecheck` valida TypeScript. Com a API e credenciais fictícias em `GDC_TEST_ADMIN_EMAIL` / `GDC_TEST_ADMIN_PASSWORD` no ambiente, use `npm run test:campaign-api`, `npm run test:remaining-cruds-api` e `npm run test:content-api`. Os testes criam e removem registros temporários.

O Expo Go Android do SDK 57 requer o ajuste documentado em [FRONTEND_MAP.md](../docs/FRONTEND_MAP.md) para importar `expo-notifications`. A notificação local e o compartilhamento de gato foram observados no emulador; push remoto requer development build. Não use documentos ou dados pessoais reais neste MVP.

