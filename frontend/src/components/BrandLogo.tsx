import { Image } from 'react-native';
import { useAppTheme } from '../theme';

const lightLogo = require('../assets/img/logo-full-transparent.png');
const darkLogo = require('../assets/img/logo-dark-transparent.png');

export function BrandLogo({ width }: { width: number }) {
  const { theme } = useAppTheme();
  const isDark = theme === 'dark';
  return (
    <Image
      source={isDark ? darkLogo : lightLogo}
      style={{ width, height: Math.round(width * (isDark ? 492 / 1600 : 1063 / 1480)) }}
      resizeMode="contain"
      accessibilityLabel="Logo Gatos da Corte"
      accessibilityRole="image"
    />
  );
}
