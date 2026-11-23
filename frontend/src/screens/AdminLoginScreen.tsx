import Ionicons from '@expo/vector-icons/Ionicons';
import { useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';

import { Text, TextInput } from '../components/AppText';
import { Screen } from '../components/Screen';
import { useAdminSession } from '../features/admin/AdminSessionContext';
import { adminAuthRepository } from '../services/adminAuthRepository';
import { ApiError } from '../services/apiClient';
import { ColorPalette, cardSurface, radius, spacing, typography, useColors, useThemedStyles } from '../theme';

export function AdminLoginScreen() {
  const colors = useColors();
  const styles = useThemedStyles(createStyles);
  const { signIn } = useAdminSession();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [visible, setVisible] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [resetMode, setResetMode] = useState(false);
  const [resetCode, setResetCode] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [success, setSuccess] = useState('');

  async function handleSignIn() {
    if (busy) return;
    setError('');
    setBusy(true);
    try {
      await signIn({ email, password });
      setPassword('');
    } catch (cause) {
      setError(cause instanceof ApiError && cause.status === 429
        ? 'Muitas tentativas. Aguarde um minuto antes de tentar novamente.'
        : 'Não foi possível entrar. Confira as credenciais do administrador local e a conexão com a API.');
    } finally {
      setBusy(false);
    }
  }

  async function handleReset() {
    if (busy) return;
    setError(''); setSuccess('');
    if (!email.trim() || !resetCode || newPassword.length < 12 || newPassword !== confirmPassword) {
      setError('Informe o e-mail, o código local e uma nova senha de pelo menos 12 caracteres; confirme a senha.');
      return;
    }
    setBusy(true);
    try {
      await adminAuthRepository.resetPassword(email, resetCode, newPassword);
      setResetCode(''); setNewPassword(''); setConfirmPassword(''); setResetMode(false);
      setSuccess('Se a conta estiver ativa, a senha foi redefinida. Entre com a nova senha.');
    } catch (cause) {
      setError(cause instanceof ApiError && cause.status === 429
        ? 'Muitas tentativas. Aguarde 15 minutos antes de tentar novamente.'
        : cause instanceof ApiError && cause.status === 503
          ? 'A redefinição local ainda não foi configurada no backend.'
          : 'Não foi possível redefinir. Confira o código local e a conexão com a API.');
    } finally { setBusy(false); }
  }

  return (
    <Screen withHeader contentStyle={styles.content}>
      <View style={styles.icon}><Ionicons name="shield-checkmark-outline" size={34} color={colors.primaryDark} /></View>
      <Text style={styles.eyebrow}>ÁREA ADMINISTRATIVA</Text>
      <Text style={styles.title}>{resetMode ? 'Redefinir senha' : 'Acesso do administrador'}</Text>
      <Text style={styles.subtitle}>Visualize o painel de gestão do Gatos da Corte.</Text>

      <View style={styles.notice}>
        <Ionicons name="information-circle-outline" size={22} color={colors.primaryDark} />
        <Text style={styles.noticeText}>Acesso local protegido pela API. Use o administrador criado no backend; a sessão fica apenas na memória do app.</Text>
      </View>

      <View style={styles.form}>
        <Text style={styles.label}>E-mail</Text>
        <TextInput
          style={styles.input}
          value={email}
          onChangeText={setEmail}
          placeholder="admin@exemplo.com"
          placeholderTextColor={colors.textSubtle}
          keyboardType="email-address"
          autoCapitalize="none"
          autoCorrect={false}
          autoComplete="off"
          textContentType="none"
          accessibilityLabel="E-mail do administrador"
        />
        {resetMode ? <>
          <Text style={styles.label}>Código de recuperação local</Text>
          <TextInput style={styles.input} value={resetCode} onChangeText={setResetCode} secureTextEntry autoCapitalize="none" autoCorrect={false} accessibilityLabel="Código de recuperação local" />
          <Text style={styles.label}>Nova senha</Text>
          <TextInput style={styles.input} value={newPassword} onChangeText={setNewPassword} secureTextEntry autoCapitalize="none" accessibilityLabel="Nova senha" />
          <Text style={styles.label}>Confirme a nova senha</Text>
          <TextInput style={styles.input} value={confirmPassword} onChangeText={setConfirmPassword} secureTextEntry autoCapitalize="none" accessibilityLabel="Confirme a nova senha" />
          <Text style={styles.noticeText}>O código é configurado no backend local. A redefinição encerra as sessões anteriores.</Text>
        </> : <><Text style={styles.label}>Senha</Text>
        <View style={styles.passwordRow}>
          <TextInput
            style={styles.passwordInput}
            value={password}
            onChangeText={setPassword}
            placeholder="Senha do administrador local"
            placeholderTextColor={colors.textSubtle}
            secureTextEntry={!visible}
            autoComplete="off"
            textContentType="none"
            accessibilityLabel="Senha do administrador"
            onSubmitEditing={handleSignIn}
          />
          <Pressable onPress={() => setVisible((value) => !value)} accessibilityRole="button" accessibilityLabel={visible ? 'Ocultar senha' : 'Mostrar senha'} hitSlop={10}>
            <Ionicons name={visible ? 'eye-off-outline' : 'eye-outline'} size={22} color={colors.textMuted} />
          </Pressable>
        </View></>}
        {success ? <Text style={styles.noticeText} accessibilityRole="alert">{success}</Text> : null}
        {error ? <Text style={styles.error} accessibilityRole="alert">{error}</Text> : null}
        <Pressable style={({ pressed }) => [styles.button, pressed && styles.pressed]} onPress={resetMode ? handleReset : handleSignIn} disabled={busy} accessibilityRole="button" accessibilityLabel={resetMode ? 'Redefinir senha' : 'Entrar na área administrativa'}>
          {busy ? <ActivityIndicator color={colors.onPrimary} /> : <Text style={styles.buttonText}>{resetMode ? 'Redefinir senha' : 'Entrar'}</Text>}
        </Pressable>
        <Pressable onPress={() => { setResetMode((current) => !current); setError(''); setSuccess(''); }} disabled={busy} accessibilityRole="button" style={styles.resetLink}>
          <Text style={styles.resetText}>{resetMode ? 'Voltar ao login' : 'Esqueci minha senha'}</Text>
        </Pressable>
      </View>
    </Screen>
  );
}

const createStyles = (colors: ColorPalette) => StyleSheet.create({
  content: { justifyContent: 'center', paddingVertical: spacing.xxl },
  icon: { width: 64, height: 64, borderRadius: radius.lg, backgroundColor: colors.primarySoft, alignItems: 'center', justifyContent: 'center', marginBottom: spacing.lg },
  eyebrow: { color: colors.primaryDark, fontSize: typography.caption, fontWeight: '800', letterSpacing: 1 },
  title: { color: colors.text, fontSize: typography.title, fontWeight: '800', marginTop: spacing.sm },
  subtitle: { color: colors.textMuted, lineHeight: 22, marginTop: spacing.sm },
  notice: { flexDirection: 'row', gap: spacing.sm, backgroundColor: colors.primarySoft, borderRadius: radius.md, padding: spacing.md, marginTop: spacing.xl },
  noticeText: { color: colors.text, flex: 1, lineHeight: 20, fontSize: typography.caption },
  form: { ...cardSurface(colors), padding: spacing.lg, marginTop: spacing.xl },
  label: { color: colors.text, fontWeight: '700', marginBottom: spacing.sm },
  input: { minHeight: 48, color: colors.text, borderWidth: 1, borderColor: colors.border, borderRadius: radius.md, paddingHorizontal: spacing.md, marginBottom: spacing.lg },
  passwordRow: { minHeight: 48, flexDirection: 'row', alignItems: 'center', borderWidth: 1, borderColor: colors.border, borderRadius: radius.md, paddingHorizontal: spacing.md },
  passwordInput: { flex: 1, minHeight: 46, color: colors.text },
  error: { color: colors.dangerText, marginTop: spacing.md, lineHeight: 20 },
  button: { minHeight: 50, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.primary, borderRadius: radius.md, marginTop: spacing.xl },
  buttonText: { color: colors.onPrimary, fontWeight: '800' },
  pressed: { opacity: 0.84 },
  resetLink: { alignItems: 'center', marginTop: spacing.lg, padding: spacing.sm },
  resetText: { color: colors.primaryDark, fontWeight: '700' },
});
