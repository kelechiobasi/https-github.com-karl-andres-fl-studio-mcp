import { DarkTheme, Stack, ThemeProvider } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { CatalogProvider } from '../lib/CatalogContext';
import { FavoritesProvider } from '../lib/FavoritesContext';
import { colors } from '../theme';

const theme = {
  ...DarkTheme,
  colors: { ...DarkTheme.colors, background: colors.bg, card: colors.bg, primary: colors.accent, text: colors.text, border: colors.border },
};

export default function RootLayout() {
  return (
    <ThemeProvider value={theme}>
      <CatalogProvider>
        <FavoritesProvider>
          <StatusBar style="light" />
          <Stack screenOptions={{ headerStyle: { backgroundColor: colors.bg }, headerTintColor: colors.text }}>
            <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
            <Stack.Screen name="category/[id]" options={{ title: '' }} />
            <Stack.Screen name="viewer" options={{ headerShown: false, animation: 'fade', contentStyle: { backgroundColor: '#000' } }} />
          </Stack>
        </FavoritesProvider>
      </CatalogProvider>
    </ThemeProvider>
  );
}
