import { Slot } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { HydrationProvider } from '../context/HydrationContext';
import { colors } from '../lib/theme';

export default function RootLayout() {
  return (
    <HydrationProvider>
      <SafeAreaProvider style={{ backgroundColor: colors.bg }}>
        <StatusBar style="light" />
        <Slot />
      </SafeAreaProvider>
    </HydrationProvider>
  );
}
