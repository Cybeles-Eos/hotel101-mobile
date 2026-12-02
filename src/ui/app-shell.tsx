import { Href, Redirect, router, usePathname } from 'expo-router';
import { ReactNode, useState } from 'react';
import { Pressable, ScrollView, View, useWindowDimensions } from 'react-native';
import {
  SafeAreaView,
  useSafeAreaInsets,
} from 'react-native-safe-area-context';
import { CASHIER, emptyCart, hasCartChanges } from '@/demo/model';
import { useDemo } from '@/demo/store';
import {
  Badge,
  Button,
  Icon,
  IconButton,
  Logo,
  Row,
  Sheet,
  T,
} from './primitives';
import { C, SIDEBAR_WIDTH } from './theme';

const destinations = [
  {
    path: '/dashboard',
    title: 'Dashboard',
    short: 'Dashboard',
    group: '',
    icon: 'view-dashboard-outline',
  },
  {
    path: '/pos',
    title: 'POS',
    short: 'POS',
    group: 'SALES & POS',
    icon: 'cart-outline',
  },
  {
    path: '/booking-board',
    title: 'Booking Board',
    short: 'Rooms',
    group: 'HOTEL / ROOMS',
    icon: 'bed-double-outline',
  },
  {
    path: '/expenses',
    title: 'Expenses',
    short: 'Expenses',
    group: 'FINANCE',
    icon: 'wallet-outline',
  },
  {
    path: '/print-queue',
    title: 'Print Queue',
    short: 'Print Queue',
    group: 'UTILITIES',
    icon: 'printer-outline',
  },
  {
    path: '/order-slips',
    title: 'Order Slips',
    short: 'Order Slips',
    group: '',
    icon: 'receipt-text-outline',
  },
] as const;
export function AppShell({ children }: { children: ReactNode }) {
  const demo = useDemo();
  const path = usePathname();
  const { width } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const expanded = width >= 1024;
  const [menuOpen, setMenuOpen] = useState(false);
  const [utilityOpen, setUtilityOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const title =
    destinations.find((d) => d.path === path)?.title || 'Booking Details';
  if (!demo.loggedIn) return <Redirect href="/" />;
  if (!demo.branchId) return <Redirect href="/branches" />;
  async function navigate(next: string) {
    if (path === next) {
      setMenuOpen(false);
      return;
    }
    if (
      demo.dirty &&
      !(await demo.confirm(
        'Discard unsaved changes?',
        'Your form has unsaved changes. Discard them and leave this screen?',
        'Discard changes',
        true,
      ))
    )
      return;
    demo.setDirty(false);
    setMenuOpen(false);
    router.push(next as Href);
  }
  async function changeBranch() {
    setUtilityOpen(false);
    setMenuOpen(false);
    if (
      (hasCartChanges(demo.cart) || demo.dirty) &&
      !(await demo.confirm(
        'Switch branch?',
        'The active cart and unsaved form will be discarded. Held transactions stay with their branch.',
        'Switch branch',
        true,
      ))
    )
      return;
    demo.setCart(emptyCart());
    demo.setDirty(false);
    router.replace('/branches');
  }
  async function signOut() {
    setUtilityOpen(false);
    setMenuOpen(false);
    if (
      await demo.confirm(
        'Log out of the demo?',
        'Your local session will end and the sample data will be restored.',
        'Logout',
      )
    ) {
      demo.logout();
      router.replace('/');
    }
  }
  async function reset() {
    setUtilityOpen(false);
    setMenuOpen(false);
    if (
      await demo.confirm(
        'Reset demo data?',
        'This will restore the sample data and discard the active cart and all local changes.',
        'Reset demo',
        true,
      )
    ) {
      demo.reset();
      router.replace('/dashboard');
    }
  }
  const nav = (
    <View
      style={{
        flex: 1,
        backgroundColor: C.nav,
        paddingHorizontal: 16,
        paddingTop: 24,
        gap: 24,
      }}
    >
      <Logo inverse compact />
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Switch branch"
        onPress={changeBranch}
        style={{
          padding: 13,
          backgroundColor: '#FFFFFF09',
          borderWidth: 1,
          borderColor: '#FFFFFF12',
          borderRadius: 9,
          gap: 5,
        }}
      >
        <T variant="caption" color="#8FA5AF">
          YOUR BRANCH
        </T>
        <Row style={{ gap: 8 }}>
          <Icon name="storefront-outline" size={17} color={C.teal} />
          <T variant="label" color={C.white} style={{ flex: 1 }}>
            {demo.branch?.name}
          </T>
          <Icon name="unfold-more-horizontal" size={15} color="#8FA5AF" />
        </Row>
      </Pressable>
      <ScrollView contentContainerStyle={{ gap: 7, paddingBottom: 12 }}>
        {destinations.map((d) => (
          <View key={d.path}>
            {!!d.group && (
              <T
                variant="caption"
                color="#6F8793"
                style={{
                  letterSpacing: 1.25,
                  marginTop: 16,
                  marginBottom: 9,
                  marginLeft: 12,
                }}
              >
                {d.group}
              </T>
            )}
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={d.title}
              onPress={() => navigate(d.path)}
              style={{
                minHeight: 49,
                borderRadius: 8,
                paddingHorizontal: 13,
                flexDirection: 'row',
                alignItems: 'center',
                gap: 12,
                backgroundColor:
                  path === d.path ||
                  (d.path === '/booking-board' && path.startsWith('/booking/'))
                    ? C.primary
                    : 'transparent',
              }}
            >
              <Icon
                name={d.icon}
                size={21}
                color={path === d.path ? C.white : '#9DB1BB'}
              />
              <T variant="label" color={path === d.path ? C.white : '#B5C4CC'}>
                {d.title}
              </T>
              {d.path === '/print-queue' &&
                demo.data.queue.some(
                  (q) =>
                    q.receipt.branchId === demo.branchId &&
                    q.status === 'Queued',
                ) && (
                  <Badge>
                    {
                      demo.data.queue.filter(
                        (q) =>
                          q.receipt.branchId === demo.branchId &&
                          q.status === 'Queued',
                      ).length
                    }
                  </Badge>
                )}
            </Pressable>
          </View>
        ))}
      </ScrollView>
      <View
        style={{
          paddingBottom: 20,
          gap: 12,
          borderTopWidth: 1,
          borderColor: '#FFFFFF0D',
          paddingTop: 14,
        }}
      >
        <Button
          label="Reset demo data"
          icon="restore"
          variant="ghost"
          tint="#B5C4CC"
          onPress={reset}
        />
        <Row>
          <View
            style={{
              width: 36,
              height: 36,
              borderRadius: 18,
              backgroundColor: '#2E4B50',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <T variant="label" color="#CBEBDF">
              MS
            </T>
          </View>
          <View style={{ flex: 1 }}>
            <T variant="label" color={C.white}>
              {CASHIER.name}
            </T>
            <T variant="caption" color="#8FA5AF">
              Cashier
            </T>
          </View>
          <IconButton
            icon="logout"
            label="Logout"
            onPress={signOut}
            color="#AFC1CA"
          />
        </Row>
      </View>
    </View>
  );
  return (
    <SafeAreaView
      edges={['top', 'left', 'right']}
      style={{ flex: 1, backgroundColor: C.white }}
    >
      <View style={{ flex: 1, flexDirection: 'row' }}>
        {expanded && <View style={{ width: SIDEBAR_WIDTH }}>{nav}</View>}
        <View
          style={{
            flex: 1,
            minWidth: 0,
            backgroundColor: path === '/dashboard' ? C.dashboard : C.bg,
          }}
        >
          <View
            style={{
              minHeight: 76,
              backgroundColor: C.white,
              borderBottomWidth: 1,
              borderColor: C.border,
              flexDirection: 'row',
              alignItems: 'center',
              paddingHorizontal: width < 600 ? 10 : 24,
              gap: 10,
            }}
          >
            {!expanded && (
              <IconButton
                icon="menu"
                label="Open navigation"
                onPress={() => setMenuOpen(true)}
              />
            )}
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Change active branch"
              onPress={changeBranch}
              style={{
                flex: 1,
                minWidth: 0,
                minHeight: 48,
                justifyContent: 'center',
                gap: 3,
              }}
            >
              <T variant={width < 600 ? 'h3' : 'h2'}>{title}</T>
              <T variant="caption" color={C.muted}>
                {demo.branch?.name} ⌄
              </T>
            </Pressable>
            {width >= 600 && (
              <IconButton
                icon="bell-outline"
                label="Cashier notifications"
                onPress={() => setNotificationsOpen(true)}
              />
            )}
            <View style={{ alignSelf: 'center' }}>
              <Badge>Demo</Badge>
            </View>
            <Row style={{ gap: 9 }}>
              <View
                accessibilityLabel={CASHIER.name}
                style={{
                  width: width < 600 ? 30 : 36,
                  height: width < 600 ? 30 : 36,
                  borderRadius: 18,
                  backgroundColor: C.mint,
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <T variant="caption" color={C.primary}>
                  MS
                </T>
              </View>
              {width >= 600 && (
                <View>
                  <T variant="label">{CASHIER.name}</T>
                  <T variant="caption" color={C.muted}>
                    Cashier
                  </T>
                </View>
              )}
            </Row>
            <IconButton
              icon="dots-vertical"
              label="Workspace utilities"
              onPress={() => setUtilityOpen(true)}
            />
          </View>
          <View style={{ flex: 1, minHeight: 0 }}>{children}</View>
          {!expanded && (
            <View
              style={{
                flexDirection: 'row',
                backgroundColor: C.white,
                borderTopWidth: 1,
                borderColor: C.border,
                paddingBottom: Math.max(insets.bottom, 4),
              }}
            >
              {destinations.slice(0, 4).map((d) => (
                <Pressable
                  key={d.path}
                  accessibilityRole="button"
                  accessibilityLabel={`Navigate to ${d.title}`}
                  onPress={() => navigate(d.path)}
                  style={{
                    flex: 1,
                    minHeight: 62,
                    justifyContent: 'center',
                    alignItems: 'center',
                    gap: 2,
                  }}
                >
                  <Icon
                    name={d.icon}
                    size={23}
                    color={
                      path === d.path ||
                      (d.path === '/booking-board' &&
                        path.startsWith('/booking/'))
                        ? C.primary
                        : '#8A979F'
                    }
                  />
                  <T
                    variant="caption"
                    color={path === d.path ? C.primary : C.muted}
                  >
                    {d.short}
                  </T>
                </Pressable>
              ))}
            </View>
          )}
        </View>
        <Sheet
          visible={menuOpen}
          title="Cashier navigation"
          onClose={() => setMenuOpen(false)}
          narrow
        >
          {destinations.map((d) => (
            <Button
              key={d.path}
              label={d.title}
              icon={d.icon}
              variant={path === d.path ? 'primary' : 'secondary'}
              onPress={() => navigate(d.path)}
            />
          ))}
          <Button
            label="Switch branch"
            icon="storefront-outline"
            variant="ghost"
            onPress={changeBranch}
          />
          <Button
            label="Reset demo data"
            icon="restore"
            variant="ghost"
            tint="#B5C4CC"
            onPress={reset}
          />
          <Button
            label="Logout"
            icon="logout"
            variant="ghost"
            onPress={signOut}
          />
        </Sheet>
        <Sheet
          visible={utilityOpen}
          title="Your workspace"
          onClose={() => setUtilityOpen(false)}
          narrow
        >
          <T variant="h3">{CASHIER.name}</T>
          <T color={C.muted}>{demo.branch?.name} · Cashier</T>
          <Button
            label="Notifications"
            icon="bell-outline"
            variant="secondary"
            onPress={() => {
              setUtilityOpen(false);
              setNotificationsOpen(true);
            }}
          />
          <Button
            label="Switch branch"
            icon="storefront-outline"
            variant="secondary"
            onPress={changeBranch}
          />
          <Button
            label="Reset demo data"
            icon="restore"
            variant="secondary"
            onPress={reset}
          />
          <Button
            label="Logout"
            icon="logout"
            variant="ghost"
            onPress={signOut}
          />
        </Sheet>
        <Sheet
          visible={notificationsOpen}
          title="Cashier notifications"
          subtitle={demo.branch?.name}
          onClose={() => setNotificationsOpen(false)}
          narrow
        >
          {[
            {
              label: `${demo.data.held.filter((h) => h.branchId === demo.branchId).length} pending held transactions`,
              icon: 'pause-circle-outline',
              path: '/pos',
            },
            {
              label: `${demo.data.rooms.filter((r) => r.branchId === demo.branchId && ['Grace period', 'Freeze Hours'].includes(r.status)).length} rooms due for check-out`,
              icon: 'timer-outline',
              path: '/booking-board',
            },
            {
              label: `${demo.data.rooms.filter((r) => r.branchId === demo.branchId && r.status === 'Housekeeping').length} rooms in housekeeping`,
              icon: 'broom',
              path: '/booking-board',
            },
            {
              label: `${demo.data.products.filter((p) => p.branchId === demo.branchId && p.stock < 5).length} low-stock products`,
              icon: 'package-variant-closed',
              path: '/pos',
            },
          ].map((n) => (
            <Button
              key={n.label}
              label={n.label}
              icon={n.icon}
              variant="secondary"
              onPress={() => {
                setNotificationsOpen(false);
                navigate(n.path);
              }}
            />
          ))}
        </Sheet>
      </View>
    </SafeAreaView>
  );
}
