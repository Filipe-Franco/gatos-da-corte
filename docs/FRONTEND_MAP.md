# Mapa do frontend mobile

Atualizado em 28/11/2026. A entrada é `frontend/App.tsx`; a navegação tipada fica em `src/navigation/RootNavigator.tsx` e `src/types/navigation.ts`.

| Responsabilidade | Local em `frontend/src/` |
| --- | --- |
| Telas públicas e administrativas | `screens/` |
| Componentes por domínio | `features/` |
| Componentes comuns | `components/` |
| Tema | `theme/` |
| DTOs e tipos | `types/` |
| Acesso à API | `services/apiClient.ts` e repositories por domínio |
| Textos legais provisórios e preferências locais | `mocks/` |

## Fluxos ligados à API

- `catRepository.ts` e `catAdminRepository.ts`: catálogo, cadastro/admin, fotos e saúde. O cadastro permite escolher foto antes de salvar; o upload ocorre após criar o gato. Em edição, o botão envia diretamente.
- `campaignRepository.ts`, `guideRepository.ts`, `partnerRepository.ts`, `adminPublicationRepository.ts` e `infoRepository.ts`: conteúdo público/admin dos nove CRUDs.
- `adminAuthRepository.ts` e `features/admin/AdminSessionContext.tsx`: login, Bearer em memória, logout e redefinição local.
- `medicationRepository.ts`: formulário público com até três anexos; `adminReceiptRepository.ts` lista pedidos reais de medicação e seus metadados. Download de anexos está só na API.
- `adoptionRepository.ts`: envia manifestações à API local e consulta/atualiza os registros administrativos.

## Recursos nativos

`features/sharing/ShareButton.tsx` abre a folha nativa do Android com **texto** de gato/campanha. Não há link público ou foto no compartilhamento.

`services/localNotificationService.ts` pede permissão e agenda uma notificação **local** após cerca de cinco segundos. `SettingsScreen.tsx` oferece o botão de teste; os interruptores de campanha/adoção são preferências em memória e não controlam esse aviso. Push remoto não está implementado.

No Expo Go Android do SDK 57, `frontend/metro.config.js` substitui somente a importação do módulo de tópicos de push ausente pelo módulo do próprio pacote. O app não usa tópicos. O aviso local foi confirmado na central de notificações do emulador. Push remoto requer development build e configuração de envio.

`expo-file-system` seleciona arquivos JPEG/PNG e PDF/JPEG/PNG no Android/iOS com permissão de leitura; na Web, o seletor usa `expo-document-picker`. O formulário de medicação exibe o botão de anexo perto do início. O Android Emulator pode receber arquivos arrastados para sua janela, em `/sdcard/Download/`.

## Limites

O conteúdo institucional inicial e a chave Pix do seed são demonstrativos. O público vê a chave oficial informada pela ONG e um QR Code estático nos detalhes de campanha e em “Mais”; o app não processa o pagamento. As capturas em `imgs_app/` são históricas. Veja [MVP_STATUS.md](MVP_STATUS.md) e [frontend/README.md](../frontend/README.md).
