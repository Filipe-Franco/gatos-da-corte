import * as DocumentPicker from 'expo-document-picker';
import { File } from 'expo-file-system';
import Ionicons from '@expo/vector-icons/Ionicons';
import { Platform, Pressable, StyleSheet, View } from 'react-native';
import { Text } from '../../components/AppText';
import { ColorPalette, radius, spacing, useColors, useThemedStyles } from '../../theme';
import { MedicationAttachment } from '../../types/medication';
import { MAX_ATTACHMENTS, MAX_ATTACHMENT_SIZE } from './validation';

export function AttachmentPicker({ files, onChange, onError }: {
  files: MedicationAttachment[]; onChange: (files: MedicationAttachment[]) => void; onError: (message: string) => void;
}) {
  const colors = useColors();
  const styles = useThemedStyles(createStyles);
  async function pick() {
    let selected: MedicationAttachment[];
    if (Platform.OS === 'web') {
      const result = await DocumentPicker.getDocumentAsync({ type: ['application/pdf', 'image/jpeg', 'image/png'], multiple: true });
      if (result.canceled) return;
      selected = result.assets.map((item) => ({ uri: item.uri, name: item.name, size: item.size, mimeType: item.mimeType, file: item.file }));
    } else {
      // O File retornado pode ser anexado ao FormData sem copiar a URI de conteúdo.
      const result = await File.pickFileAsync({ mimeTypes: ['application/pdf', 'image/jpeg', 'image/png'], multipleFiles: true });
      if (result.canceled) return;
      selected = result.result.map((file) => ({ uri: file.uri, name: file.name, size: file.size, mimeType: file.type, file }));
    }
    if (files.length + selected.length > MAX_ATTACHMENTS) { onError('Selecione até três arquivos.'); return; }
    if (selected.some((item) => item.size && item.size > MAX_ATTACHMENT_SIZE)) { onError('Cada arquivo deve ter até 10 MB.'); return; }
    if (selected.some((item) => !item.file)) { onError('Não foi possível ler um dos arquivos selecionados.'); return; }
    onError(''); onChange([...files, ...selected]);
  }
  return <View style={styles.container}>
    <Pressable onPress={() => { void pick().catch(() => onError('Não foi possível abrir os documentos.')); }} disabled={files.length >= MAX_ATTACHMENTS} accessibilityRole="button" accessibilityLabel="Anexar receita ou exame" accessibilityState={{ disabled: files.length >= MAX_ATTACHMENTS }} style={[styles.button, files.length >= MAX_ATTACHMENTS && styles.disabled]}>
      <Ionicons name="attach-outline" size={22} color={colors.onPrimary} />
      <Text style={styles.buttonText}>{files.length >= MAX_ATTACHMENTS ? 'Limite de 3 arquivos atingido' : 'Anexar receita ou exame'}</Text>
    </Pressable>
    <Text style={styles.hint}>PDF, JPEG ou PNG · até 3 arquivos de 10 MB cada</Text>
    {files.map((file, index) => <Pressable key={`${file.uri}-${index}`} onPress={() => onChange(files.filter((_, at) => at !== index))} accessibilityRole="button" accessibilityLabel={`Remover ${file.name}`} style={styles.file}>
      <Text style={styles.fileName}>{file.name}</Text>
      <Ionicons name="close-circle-outline" size={22} color={colors.dangerText} />
    </Pressable>)}
  </View>;
}

const createStyles = (colors: ColorPalette) => StyleSheet.create({
  container: { marginBottom: spacing.lg },
  button: { minHeight: 52, backgroundColor: colors.primary, borderRadius: radius.md, alignItems: 'center', justifyContent: 'center', flexDirection: 'row', gap: spacing.sm, paddingHorizontal: spacing.md },
  buttonText: { color: colors.onPrimary, fontWeight: '800', textAlign: 'center' },
  disabled: { opacity: 0.6 },
  hint: { color: colors.textMuted, marginTop: spacing.sm },
  file: { minHeight: 48, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.sm, borderWidth: 1, borderColor: colors.border, borderRadius: radius.md, backgroundColor: colors.surface, padding: spacing.sm, marginTop: spacing.sm },
  fileName: { color: colors.text, flex: 1 },
});
