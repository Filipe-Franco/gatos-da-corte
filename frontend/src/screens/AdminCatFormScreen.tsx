import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useFocusEffect } from '@react-navigation/native';
import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Alert, Pressable, StyleSheet, View } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import type { ImagePickerAsset } from 'expo-image-picker';

import { Text } from '../components/AppText';
import { Screen } from '../components/Screen';
import { AdminCatFields } from '../features/admin/AdminCatFields';
import { AdminButton, AdminFeedback } from '../features/admin/AdminUi';
import { useUnsavedChanges } from '../features/admin/useUnsavedChanges';
import { catRepository, parseAgeLabel } from '../services/catRepository';
import { catAdminRepository } from '../services/catAdminRepository';
import { ColorPalette, radius, spacing, typography, useColors, useThemedStyles } from '../theme';
import { CatDraft } from '../types/cat';
import { AdminStackParamList } from '../types/navigation';

type Props = NativeStackScreenProps<AdminStackParamList, 'AdminCatForm'>;

const emptyDraft: CatDraft = {
  name: '',
  ageLabel: '',
  sex: 'female',
  shortDescription: '',
  description: '',
  adoptionStatus: 'not_available',
  careStatus: 'healthy',
  castrated: false,
  vaccinated: false,
  traits: [],
  published: true,
};

export function AdminCatFormScreen({ navigation, route }: Props) {
  const colors = useColors();
  const styles = useThemedStyles(createStyles);
  const catId = route.params?.catId;
  const [draft, setDraft] = useState<CatDraft>(emptyDraft);
  const [initialDraft, setInitialDraft] = useState<CatDraft>(emptyDraft);
  const [traitsText, setTraitsText] = useState('');
  const [initialTraitsText, setInitialTraitsText] = useState('');
  const [loading, setLoading] = useState(Boolean(catId));
  const [missing, setMissing] = useState(false);
  const [loadError, setLoadError] = useState(false);
  const [reload, setReload] = useState(0);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [pendingPhoto, setPendingPhoto] = useState<ImagePickerAsset | null>(null);
  const { imageUrl: _currentImage, ...draftFields } = draft;
  const { imageUrl: _initialImage, ...initialFields } = initialDraft;
  const leaveAfterSave = useUnsavedChanges(JSON.stringify(draftFields) !== JSON.stringify(initialFields) || traitsText !== initialTraitsText || Boolean(pendingPhoto));

  useEffect(() => {
    if (!catId) return;
    let active = true;
    catRepository.getForAdminById(catId).then((cat) => {
      if (!active) return;
      if (!cat) setMissing(true);
      else {
        setDraft(cat); setInitialDraft(cat);
        setTraitsText(cat.traits.join(', ')); setInitialTraitsText(cat.traits.join(', '));
      }
    }).catch(() => { if (active) setLoadError(true); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [catId, reload]);

  useFocusEffect(useCallback(() => {
    if (!catId) return;
    let active = true;
    catRepository.getForAdminById(catId).then((cat) => {
      if (active && cat) setDraft((value) => ({ ...value, imageUrl: cat.imageUrl }));
    }).catch(() => { if (active) setError('Não foi possível atualizar a foto de capa.'); });
    return () => { active = false; };
  }, [catId]));

  function preparedDraft(): CatDraft | null {
    const input: CatDraft = {
      ...draft,
      name: draft.name.trim(),
      ageLabel: draft.ageLabel.trim(),
      shortDescription: draft.shortDescription.trim(),
      description: draft.description.trim(),
      traits: [...new Set(traitsText.split(',').map((trait) => trait.trim()).filter(Boolean))],
    };
    if (!input.name || !input.ageLabel || !input.shortDescription || !input.description) {
      setError('Preencha nome, idade exibida, descrição curta e história do gato.');
      return null;
    }
    try { parseAgeLabel(input.ageLabel); }
    catch { setError('Informe a idade como “2 anos” ou “8 meses”.'); return null; }
    setError('');
    return input;
  }

  function preview() {
    const input = preparedDraft();
    if (input) navigation.navigate('AdminPreview', { kind: 'cat', draft: input });
  }

  async function choosePhoto() {
    if (saving) return;
    try {
      const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], allowsEditing: false, quality: 1 });
      if (result.canceled || !result.assets[0]) return;
      const asset = result.assets[0];
      if (asset.fileSize && asset.fileSize > 8 * 1024 * 1024) { setError('A foto deve ter até 8 MB.'); return; }
      if (asset.width * asset.height > 20_000_000) { setError('A foto tem resolução grande demais.'); return; }
      if (asset.mimeType && !['image/jpeg', 'image/png'].includes(asset.mimeType)) { setError('Escolha uma foto JPEG ou PNG.'); return; }
      setError('');
      if (!catId) { setPendingPhoto(asset); return; }
      setSaving(true);
      try {
        await catAdminRepository.uploadPhoto(catId, asset, `Foto de ${draft.name || 'gato'}`);
        const updated = await catRepository.getForAdminById(catId).catch(() => undefined);
        if (updated) setDraft((current) => ({ ...current, imageUrl: updated.imageUrl }));
      } catch { setError('Não foi possível enviar a foto. Verifique a conexão e tente novamente.'); }
      finally { setSaving(false); }
    } catch { setError('Não foi possível abrir as fotos do dispositivo.'); }
  }

  async function save() {
    if (saving) return;
    const input = preparedDraft();
    if (!input) return;
    setSaving(true);
    try {
      if (catId) await catRepository.update(catId, input);
      else {
        const created = await catRepository.create(input);
        setDraft(input); setInitialDraft(input); setInitialTraitsText(traitsText);
        if (pendingPhoto) {
          try { await catAdminRepository.uploadPhoto(created.id, pendingPhoto, `Foto de ${input.name}`); }
          catch { Alert.alert('Gato cadastrado', 'A foto não foi enviada. Tente novamente em “Gerenciar fotos”.'); }
        }
        setPendingPhoto(null);
        navigation.navigate('AdminCatPhotos', { catId: created.id });
        return;
      }
      leaveAfterSave();
    } catch {
      setError('Não foi possível salvar o gato. Tente novamente.');
    } finally {
      setSaving(false);
    }
  }

  function confirmRemove() {
    if (!catId) return;
    Alert.alert('Remover gato?', 'Esta ação removerá o gato do banco local, incluindo fotos, registros de saúde e solicitações de adoção vinculadas.', [
      { text: 'Cancelar', style: 'cancel' },
      { text: 'Remover', style: 'destructive', onPress: () => { setSaving(true); catRepository.remove(catId).then(leaveAfterSave).catch(() => setError('Não foi possível remover. Confira se há protocolos de adoção vinculados.')).finally(() => setSaving(false)); } },
    ]);
  }

  return (
    <Screen withHeader>
      <Pressable onPress={() => navigation.goBack()} accessibilityRole="button" style={styles.back}><Text style={styles.backText}>‹ Voltar para gatos</Text></Pressable>
      <Text style={styles.title}>{catId ? 'Editar gato' : 'Cadastrar gato'}</Text>
      <Text style={styles.subtitle}>As alterações são salvas na API e permanecem no banco local.</Text>
      {loading ? <ActivityIndicator color={colors.primary} accessibilityLabel="Carregando gato" /> : loadError ? <AdminFeedback message="Não foi possível carregar o gato." onRetry={() => { setLoading(true); setLoadError(false); setReload((value) => value + 1); }} /> : missing ? (
        <Text style={styles.error}>Gato não encontrado.</Text>
      ) : (
        <View>
          <AdminButton label={catId ? 'Enviar foto do dispositivo' : 'Escolher foto para enviar ao cadastrar'} onPress={() => { void choosePhoto(); }} busy={saving} />
          {pendingPhoto && !catId ? <Text style={styles.note}>Foto selecionada: {pendingPhoto.fileName || 'imagem do dispositivo'}. Será enviada ao cadastrar o gato.</Text> : null}
          {catId ? <>
            <AdminButton label="Gerenciar fotos" onPress={() => navigation.navigate('AdminCatPhotos', { catId })} />
            <AdminButton label="Registros de saúde" onPress={() => navigation.navigate('AdminCatHealth', { catId })} />
          </> : null}
          {!catId ? <Text style={styles.note}>A foto é opcional. Depois de cadastrar, você também poderá gerenciar as fotos do gato.</Text> : null}
          <AdminCatFields draft={draft} traitsText={traitsText} onChange={(patch) => setDraft((value) => ({ ...value, ...patch }))} onTraitsChange={setTraitsText} />
          {catId ? <Text style={styles.note}>A foto atual é preservada. Use “Gerenciar fotos” para trocar a capa ou adicionar outras imagens.</Text> : null}
          {error ? <Text style={styles.error} accessibilityRole="alert">{error}</Text> : null}
          <AdminButton label="Prévia antes de salvar" onPress={preview} busy={saving} />
          <Pressable style={[styles.save, saving && styles.disabled]} onPress={save} disabled={saving} accessibilityRole="button">
            {saving ? <ActivityIndicator color={colors.onPrimary} /> : <Text style={styles.saveText}>{catId ? 'Salvar alterações' : 'Cadastrar gato'}</Text>}
          </Pressable>
          {catId ? <AdminButton label="Remover do banco local" onPress={confirmRemove} busy={saving} destructive /> : null}
        </View>
      )}
    </Screen>
  );
}

const createStyles = (colors: ColorPalette) => StyleSheet.create({
  back: { alignSelf: 'flex-start', minHeight: 44, justifyContent: 'center', marginBottom: spacing.sm },
  backText: { color: colors.primaryDark, fontWeight: '700' },
  title: { color: colors.text, fontSize: typography.title, fontWeight: '800' },
  subtitle: { color: colors.textMuted, lineHeight: 21, marginTop: spacing.xs, marginBottom: spacing.xl },
  note: { color: colors.textMuted, fontSize: typography.caption, lineHeight: 18, marginBottom: spacing.lg },
  error: { color: colors.dangerText, marginBottom: spacing.md, lineHeight: 20 },
  save: { minHeight: 50, backgroundColor: colors.primary, borderRadius: radius.md, alignItems: 'center', justifyContent: 'center', marginBottom: spacing.xl },
  saveText: { color: colors.onPrimary, fontWeight: '800' },
  disabled: { opacity: 0.7 },
});
