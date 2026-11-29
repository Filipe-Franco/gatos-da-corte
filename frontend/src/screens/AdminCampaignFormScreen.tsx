import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Alert } from 'react-native';

import { Text } from '../components/AppText';
import { Screen } from '../components/Screen';
import { AdminButton, AdminChoices, AdminFeedback, AdminField, AdminHeading, AdminNotice } from '../features/admin/AdminUi';
import { ONG_PIX_KEY } from '../features/campaigns/pixPayload';
import { useUnsavedChanges } from '../features/admin/useUnsavedChanges';
import { campaignRepository } from '../services/campaignRepository';
import { useColors } from '../theme';
import { CampaignDraft } from '../types/campaign';
import { AdminStackParamList } from '../types/navigation';

type Props = NativeStackScreenProps<AdminStackParamList, 'AdminCampaignForm'>;
type Draft = { title: string; description: string; goal: string; raised: string; startsOn: string; endsOn: string; pixKey: string; published: boolean };
const blank: Draft = { title: '', description: '', goal: '', raised: '0', startsOn: '', endsOn: '', pixKey: '', published: false };
const validDate = (value: string) => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T12:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
};
const toCents = (value: string) => {
  const normalized = value.trim().replace(',', '.');
  if (!/^\d+(\.\d{1,2})?$/.test(normalized)) return null;
  const [whole, decimals = ''] = normalized.split('.');
  const cents = Number(whole) * 100 + Number(decimals.padEnd(2, '0'));
  return Number.isSafeInteger(cents) ? cents : null;
};
const fromCents = (cents: number) => (cents / 100).toFixed(2).replace('.', ',');

export function AdminCampaignFormScreen({ navigation, route }: Props) {
  const colors = useColors();
  const id = route.params?.campaignId;
  const [draft, setDraft] = useState<Draft>(blank);
  const [initialDraft, setInitialDraft] = useState<Draft>(blank);
  const [loading, setLoading] = useState(Boolean(id));
  const [missing, setMissing] = useState(false);
  const [loadError, setLoadError] = useState(false);
  const [reload, setReload] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const change = (patch: Partial<Draft>) => setDraft((value) => ({ ...value, ...patch }));
  const leaveAfterSave = useUnsavedChanges(JSON.stringify(draft) !== JSON.stringify(initialDraft));

  useEffect(() => {
    if (!id) return;
    let active = true;
    campaignRepository.getForAdminById(id).then((item) => {
      if (!active) return;
      if (!item) setMissing(true);
      else {
        const loaded = { title: item.title, description: item.description, goal: fromCents(item.goalCents), raised: fromCents(item.raisedCents), startsOn: item.startsOn ?? '', endsOn: item.endsOn ?? '', pixKey: item.pixKey ?? '', published: item.published };
        setDraft(loaded); setInitialDraft(loaded);
      }
    }).catch(() => { if (active) setLoadError(true); }).finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [id, reload]);

  function preparedDraft(): CampaignDraft | null {
    const goalCents = toCents(draft.goal);
    const raisedCents = toCents(draft.raised);
    if (!draft.title.trim() || !draft.description.trim() || goalCents === null || goalCents <= 0 || raisedCents === null) {
      setError('Preencha título, descrição e meta positiva. Use valores válidos em reais.');
      return null;
    }
    const startsOn = draft.startsOn.trim() || null;
    const endsOn = draft.endsOn.trim() || null;
    if ((startsOn && !validDate(startsOn)) || (endsOn && !validDate(endsOn)) || (startsOn && endsOn && endsOn < startsOn)) {
      setError('Use datas válidas em AAAA-MM-DD; o término deve ser igual ou posterior ao início.');
      return null;
    }
    if (draft.pixKey.trim() && (draft.pixKey.trim().length > 77 || !/^[\x20-\x7E]+$/.test(draft.pixKey.trim()))) {
      setError('Use uma chave Pix demonstrativa de até 77 caracteres, sem acentos.');
      return null;
    }
    setError('');
    return { title: draft.title.trim(), description: draft.description.trim(), goalCents, raisedCents, startsOn, endsOn, pixKey: draft.pixKey.trim() || undefined, published: draft.published };
  }

  function preview() {
    const input = preparedDraft();
    if (input) navigation.navigate('AdminPreview', { kind: 'campaign', draft: input });
  }

  async function save() {
    if (busy) return;
    const input = preparedDraft();
    if (!input) return;
    setBusy(true); setError('');
    try {
      if (id) await campaignRepository.update(id, input);
      else await campaignRepository.create(input);
      leaveAfterSave();
    } catch { setError('Não foi possível salvar a campanha.'); }
    finally { setBusy(false); }
  }

  function confirmRemove() {
    if (!id) return;
    Alert.alert('Remover campanha?', 'A campanha será excluída da API local.', [
      { text: 'Cancelar', style: 'cancel' },
      { text: 'Remover', style: 'destructive', onPress: () => { setBusy(true); campaignRepository.remove(id).then(leaveAfterSave).catch(() => setError('Não foi possível remover a campanha.')).finally(() => setBusy(false)); } },
    ]);
  }

  return <Screen withHeader>
    <AdminHeading title={id ? 'Editar campanha' : 'Nova campanha'} onBack={() => navigation.goBack()} />
    {loading ? <ActivityIndicator color={colors.primary} /> : loadError ? <AdminFeedback message="Não foi possível carregar a campanha." onRetry={() => { setLoading(true); setLoadError(false); setReload((value) => value + 1); }} /> : missing ? <Text>Campanha não encontrada.</Text> : <>
      <AdminNotice>Os valores são demonstrativos. O público vê a chave Pix oficial {ONG_PIX_KEY} com QR Code estático. O campo abaixo é apenas para testar o dado administrativo da campanha.</AdminNotice>
      <AdminField label="Título *" value={draft.title} onChangeText={(title) => change({ title })} maxLength={160} />
      <AdminField label="Descrição *" value={draft.description} onChangeText={(description) => change({ description })} multiline />
      <AdminField label="Meta em reais *" value={draft.goal} onChangeText={(goal) => change({ goal })} keyboardType="decimal-pad" placeholder="1500,00" />
      <AdminField label="Arrecadado em reais *" value={draft.raised} onChangeText={(raised) => change({ raised })} keyboardType="decimal-pad" />
      <AdminField label="Início (AAAA-MM-DD)" value={draft.startsOn} onChangeText={(startsOn) => change({ startsOn })} placeholder="2026-11-21" />
      <AdminField label="Término (AAAA-MM-DD)" value={draft.endsOn} onChangeText={(endsOn) => change({ endsOn })} placeholder="2026-12-21" hint="Os dias restantes são calculados a partir desta data." />
      <AdminField label="Chave Pix demonstrativa" value={draft.pixKey} onChangeText={(pixKey) => change({ pixKey })} maxLength={77} hint="Campo apenas para teste da API. Não é exibido no app público." />
      <AdminChoices label="Visibilidade" value={draft.published ? 'published' : 'draft'} options={[{ value: 'draft', label: 'Rascunho' }, { value: 'published', label: 'Publicada' }]} onChange={(value) => change({ published: value === 'published' })} />
      {error ? <Text accessibilityRole="alert" style={{ color: colors.dangerText, marginBottom: 16 }}>{error}</Text> : null}
      <AdminButton label="Prévia antes de salvar" onPress={preview} busy={busy} />
      <AdminButton label="Salvar campanha" onPress={save} busy={busy} />
      {id ? <AdminButton label="Remover campanha" onPress={confirmRemove} busy={busy} destructive /> : null}
    </>}
  </Screen>;
}
