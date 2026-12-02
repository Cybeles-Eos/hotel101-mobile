import { Slot } from 'expo-router';
import { AppShell } from '@/ui/app-shell';
export default function CashierLayout() {
  return (
    <AppShell>
      <Slot />
    </AppShell>
  );
}
