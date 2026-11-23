import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Alert, StyleSheet } from 'react-native';

import { Text } from '../components/AppText';
import { Screen } from '../components/Screen';
import { AdminButton, AdminChoices, AdminFeedback, AdminField, AdminHeading, AdminNotice } from '../features/admin/AdminUi';
import { useUnsavedChanges } from '../features/admin/useUnsavedChanges';
import { guideRepository, guideSlug } from '../services/guideRepository';
import { ColorPalette, spacing, useColors, useThemedStyles } from '../theme';
import { AdminStackParamList } from '../types/navigation';

type Props = NativeStackScreenProps<AdminStackParamList, 'AdminCategoryForm'>;

export function AdminCategoryFormScreen({ navigation, route }: Props) {
  const colors = useColors();
  const styles = useThemedStyles(createStyles);
  const id = route.params?.categoryId;
  const [name, setName] = useState('');
  const [slug, setSlug] = useState('');
  const [position, setPosition] = useState('0');
  const [published, setPublished] = useState(false);
  const [initialValue, setInitialValue] = useState('');
  const [loading, setLoading] = useState(Boolean(id));
  const [missing, setMissing] = useState(false);
  const [loadError, setLoadError] = useState(false);
  const [reload, setReload] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const leaveAfterSave = useUnsavedChanges(JSON.stringify({ name, slug, position, published }) !== initialValue);

  useEffect(() => {
    if (!id) return;
    let active = true;
    guideRepository.getCategoryById(id).then((item) => { if (active) { if (item) {
      setName(item.name); setSlug(item.slug ?? ''); setPosition(String(item.position ?? 0)); setPublished(item.published ?? false);
      setInitialValue(JSON.stringify({ name: item.name, slug: item.slug ?? '', position: String(item.position ?? 0), published: item.published ?? false }));
    } else setMissing(true); } })
      .catch(() => { if (active) setLoadError(true); }).finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [id, reload]);

  async function save() {
    const cleaned = name.trim();
    if (!cleaned) { setError('Informe o nome da categoria.'); return; }
    const finalSlug = slug.trim() || guideSlug(cleaned);
    const order = Number(position);
    if (!finalSlug || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(finalSlug) || !Number.isInteger(order) || order < 0) {
      setError('Informe um slug válido e uma posição inteira não negativa.'); return;
    }
    setBusy(true); setError('');
    try {
      const options = { slug: finalSlug, position: order, published };
      if (id) await guideRepository.updateCategory(id, cleaned, options);
      else await guideRepository.createCategory(cleaned, options);
      leaveAfterSave();
    } catch { setError('Não foi possível salvar. Confira se já existe uma categoria com este nome.'); }
    finally { setBusy(false); }
  }

  function confirmRemove() {
    if (!id) return;
    Alert.alert('Remover categoria?', 'Categorias com artigos vinculados não podem ser removidas.', [
      { text: 'Cancelar', style: 'cancel' },
      { text: 'Remover', style: 'destructive', onPress: () => { setBusy(true); guideRepository.removeCategory(id).then(leaveAfterSave).catch(() => setError('Remova ou transfira os artigos desta categoria antes de excluí-la.')).finally(() => setBusy(false)); } },
    ]);
  }

  return <Screen withHeader>
    <AdminHeading title={id ? 'Editar categoria' : 'Nova categoria'} onBack={() => navigation.goBack()} />
    {loading ? <ActivityIndicator color={colors.primary} /> : loadError ? <AdminFeedback message="Não foi possível carregar a categoria." onRetry={() => { setLoading(true); setLoadError(false); setReload((value) => value + 1); }} /> : missing ? <Text>Categoria não encontrada.</Text> : <>
      <AdminNotice>Alterações são salvas na API local. Artigos de categorias em rascunho não aparecem no Guia público.</AdminNotice>
      <AdminField label="Nome *" value={name} onChangeText={setName} maxLength={120} />
      <AdminField label="Slug" value={slug} onChangeText={setSlug} maxLength={140} hint="Em branco, será gerado a partir do nome." />
      <AdminField label="Posição" value={position} onChangeText={setPosition} keyboardType="number-pad" />
      <AdminChoices label="Visibilidade" value={published ? 'published' : 'draft'} options={[{ value: 'draft', label: 'Rascunho' }, { value: 'published', label: 'Publicada' }]} onChange={(value) => setPublished(value === 'published')} />
      {error ? <Text style={styles.error} accessibilityRole="alert">{error}</Text> : null}
      <AdminButton label="Salvar categoria" onPress={save} busy={busy} />
      {id ? <AdminButton label="Remover categoria" onPress={confirmRemove} busy={busy} destructive /> : null}
    </>}
  </Screen>;
}

const createStyles = (colors: ColorPalette) => StyleSheet.create({ error: { color: colors.dangerText, marginBottom: spacing.md } });
