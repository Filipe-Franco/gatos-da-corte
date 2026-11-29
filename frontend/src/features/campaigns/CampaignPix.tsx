import Ionicons from '@expo/vector-icons/Ionicons';
import { useMemo } from 'react';
import { StyleSheet, View } from 'react-native';
import qrcode from 'qrcode-generator';

import { Text } from '../../components/AppText';
import { ColorPalette, cardSurface, radius, spacing, typography, useColors, useThemedStyles } from '../../theme';
import { buildStaticPixPayload, ONG_PIX_KEY } from './pixPayload';

export function CampaignPix() {
  const colors = useColors();
  const styles = useThemedStyles(createStyles);
  const matrix = useMemo(() => {
    try {
      const qr = qrcode(0, 'M');
      qr.addData(buildStaticPixPayload(ONG_PIX_KEY));
      qr.make();
      return Array.from({ length: qr.getModuleCount() }, (_, row) =>
        Array.from({ length: qr.getModuleCount() }, (_, column) => qr.isDark(row, column)));
    } catch { return null; }
  }, []);

  const cellSize = matrix ? Math.floor(232 / matrix.length) : 0;
  return <View style={styles.panel}>
      <View style={styles.heading}><Ionicons name="qr-code-outline" size={22} color={colors.primaryDark} /><Text style={styles.title}>Apoie via Pix</Text></View>
      <Text style={styles.label}>Chave Pix da ONG (e-mail)</Text>
      <Text style={styles.key} selectable>{ONG_PIX_KEY}</Text>
      {matrix ? <View style={styles.qrFrame} accessible accessibilityLabel={`QR Code Pix para a chave ${ONG_PIX_KEY}`}>
        {matrix.map((row, rowIndex) => <View key={rowIndex} style={styles.qrRow}>
          {row.map((dark, columnIndex) => <View key={columnIndex} style={{ width: cellSize, height: cellSize, backgroundColor: dark ? '#111111' : '#FFFFFF' }} />)}
        </View>)}
      </View> : <Text style={styles.warning}>Não foi possível gerar o QR Code. Use a chave Pix acima.</Text>}
      <Text style={styles.hint}>QR Code estático, sem valor definido. Antes de confirmar no banco, confira os dados do recebedor.</Text>
  </View>;
}

const createStyles = (colors: ColorPalette) => StyleSheet.create({
  panel: { ...cardSurface(colors), marginTop: spacing.lg, padding: spacing.lg, alignItems: 'center' },
  heading: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, marginBottom: spacing.md },
  title: { color: colors.primaryDark, fontSize: typography.subheading, fontWeight: '800' },
  label: { color: colors.textMuted, fontWeight: '700' },
  key: { color: colors.text, fontSize: typography.body, fontWeight: '800', textAlign: 'center', marginTop: spacing.sm },
  qrFrame: { backgroundColor: '#FFFFFF', padding: 16, marginTop: spacing.lg, borderRadius: radius.sm },
  qrRow: { flexDirection: 'row' },
  hint: { color: colors.textMuted, textAlign: 'center', lineHeight: 20, marginTop: spacing.lg },
  warning: { color: colors.dangerText, textAlign: 'center', marginTop: spacing.lg },
});
