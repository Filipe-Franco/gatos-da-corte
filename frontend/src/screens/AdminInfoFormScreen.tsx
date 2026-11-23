import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Alert, StyleSheet } from 'react-native';
import { Text } from '../components/AppText';
import { Screen } from '../components/Screen';
import { AdminButton, AdminChoices, AdminFeedback, AdminField, AdminHeading, AdminNotice } from '../features/admin/AdminUi';
import { useUnsavedChanges } from '../features/admin/useUnsavedChanges';
import { infoRepository } from '../services/infoRepository';
import { ColorPalette, spacing, useColors, useThemedStyles } from '../theme';
import { InfoSection } from '../types/info';
import { AdminStackParamList } from '../types/navigation';

type Props = NativeStackScreenProps<AdminStackParamList, 'AdminInfoForm'>;
type ActionChoice = 'none' | 'cats' | 'campaigns' | 'both';
type Draft = { id: string; title: string; body: string; position: string; published: boolean; actionChoice: ActionChoice };
const blank: Draft = { id: '', title: '', body: '', position: '0', published: false, actionChoice: 'none' };

function choiceFrom(item: InfoSection): ActionChoice {
  const cats = item.actions?.some((action) => action.route === 'Cats');
  const campaigns = item.actions?.some((action) => action.route === 'Campaigns');
  return cats && campaigns ? 'both' : cats ? 'cats' : campaigns ? 'campaigns' : 'none';
}

function actionsFrom(choice: ActionChoice): InfoSection['actions'] {
  return [
    ...(choice === 'cats' || choice === 'both' ? [{ label: 'Ver gatos', route: 'Cats' as const }] : []),
    ...(choice === 'campaigns' || choice === 'both' ? [{ label: 'Ver campanhas', route: 'Campaigns' as const }] : []),
  ];
}

export function AdminInfoFormScreen({ navigation, route }: Props) {
  const colors = useColors();
  const styles = useThemedStyles(createStyles);
  const id = route.params?.sectionId;
  const [draft, setDraft] = useState<Draft>(blank);
  const [initialDraft, setInitialDraft] = useState<Draft>(blank);
  const [loading, setLoading] = useState(Boolean(id));
  const [missing, setMissing] = useState(false);
  const [loadError, setLoadError] = useState(false);
  const [reload, setReload] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const leaveAfterSave = useUnsavedChanges(JSON.stringify(draft) !== JSON.stringify(initialDraft));
  const change = (patch: Partial<Draft>) => setDraft((value) => ({ ...value, ...patch }));

  useEffect(() => {
    if (!id) return;
    let active = true;
    infoRepository.getForAdmin(id).then((item) => {
      if (!active) return;
      if (!item) { setMissing(true); return; }
      const loaded: Draft = { id: item.id, title: item.title, body: item.body, position: String(item.position ?? 0), published: item.published ?? false, actionChoice: choiceFrom(item) };
      setDraft(loaded); setInitialDraft(loaded);
    }).catch(() => { if (active) setLoadError(true); }).finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [id, reload]);

  function prepared(): InfoSection | null {
    const position = Number(draft.position);
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(draft.id) || draft.id.length > 40 || !draft.title.trim() || !draft.body.trim() || !Number.isInteger(position) || position < 0) {
      setError('Informe chave (letras minúsculas e hífens), título, texto e posição válida.');
      return null;
    }
    setError('');
    return { id: draft.id, title: draft.title.trim(), body: draft.body.trim(), position, published: draft.published, actions: actionsFrom(draft.actionChoice) };
  }

  async function save() {
    if (busy) return;
    const input = prepared();
    if (!input) return;
    setBusy(true);
    try {
      if (id) await infoRepository.updateDetails(id, input);
      else await infoRepository.create(input);
      leaveAfterSave();
    } catch { setError('Não foi possível salvar a seção. Confira se a chave já existe.'); }
    finally { setBusy(false); }
  }

  function confirmRemove() {
    if (!id) return;
    Alert.alert('Remover seção?', 'A seção será excluída da API local.', [
      { text: 'Cancelar', style: 'cancel' },
      { text: 'Remover', style: 'destructive', onPress: () => {
        setBusy(true);
        infoRepository.remove(id).then(leaveAfterSave).catch(() => setError('Não foi possível remover a seção.')).finally(() => setBusy(false));
      } },
    ]);
  }

  return <Screen withHeader>
    <AdminHeading title={id ? 'Editar informação' : 'Nova informação'} onBack={() => navigation.goBack()} />
    {loading ? <ActivityIndicator color={colors.primary} /> : loadError ? <AdminFeedback message="Não foi possível carregar esta seção." onRetry={() => { setLoading(true); setLoadError(false); setReload((value) => value + 1); }} /> : missing ? <Text>Seção indisponível.</Text> : <>
      <AdminNotice>Revise os textos legais com a ONG antes de publicar. A chave identifica a seção e não pode ser alterada depois da criação.</AdminNotice>
      <AdminField label="Chave *" value={draft.id} onChangeText={(value) => { if (!id) change({ id: value }); }} maxLength={40} hint="Exemplo: sobre-nos. Depois de criada, permanece fixa." />
      <AdminField label="Título *" value={draft.title} onChangeText={(title) => change({ title })} maxLength={120} />
      <AdminField label="Texto público *" value={draft.body} onChangeText={(body) => change({ body })} multiline />
      <AdminField label="Posição" value={draft.position} onChangeText={(position) => change({ position })} keyboardType="number-pad" />
      <AdminChoices label="Links internos" value={draft.actionChoice} options={[{ value: 'none', label: 'Nenhum' }, { value: 'cats', label: 'Gatos' }, { value: 'campaigns', label: 'Campanhas' }, { value: 'both', label: 'Ambos' }]} onChange={(actionChoice) => change({ actionChoice })} />
      <AdminChoices label="Visibilidade" value={draft.published ? 'published' : 'draft'} options={[{ value: 'draft', label: 'Rascunho' }, { value: 'published', label: 'Publicada' }]} onChange={(value) => change({ published: value === 'published' })} />
      {error ? <Text style={styles.error} accessibilityRole="alert">{error}</Text> : null}
      <AdminButton label="Salvar seção" onPress={save} busy={busy} />
      {id ? <AdminButton label="Remover seção" onPress={confirmRemove} busy={busy} destructive /> : null}
    </>}
  </Screen>;
}

const createStyles = (colors: ColorPalette) => StyleSheet.create({ error: { color: colors.dangerText, marginBottom: spacing.md } });
