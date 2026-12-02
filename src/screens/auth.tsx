import { LinearGradient } from 'expo-linear-gradient';
import { Redirect, router } from 'expo-router';
import { useState } from 'react';
import {
  Image,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  View,
  useWindowDimensions,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { CASHIER, DEMO_CREDENTIALS } from '@/demo/model';
import { useDemo } from '@/demo/store';
import {
  Badge,
  Button,
  Check,
  Field,
  Icon,
  IconButton,
  Logo,
  Row,
  T,
} from '@/ui/primitives';
import { C, shadow } from '@/ui/theme';

export function LoginScreen() {
  const demo = useDemo();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [visible, setVisible] = useState(false);
  const [remember, setRemember] = useState(true);
  const [verified, setVerified] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(false);
  async function login() {
    const next: Record<string, string> = {};
    if (!username.trim()) next.username = 'Email/Username is required.';
    if (!password) next.password = 'Password is required.';
    if (!verified)
      next.verification = 'Complete the demo verification to continue.';
    setErrors(next);
    if (Object.keys(next).length) return;
    setLoading(true);
    await new Promise((resolve) => setTimeout(resolve, 650));
    setLoading(false);
    if (
      ![DEMO_CREDENTIALS.username, 'cashier'].includes(
        username.trim().toLowerCase(),
      ) ||
      password !== DEMO_CREDENTIALS.password
    ) {
      setErrors({
        login: 'Invalid demo credentials. Use the sample account below.',
      });
      return;
    }
    demo.setLoggedIn(true);
    router.replace('/branches');
  }
  if (demo.loggedIn)
    return <Redirect href={demo.branchId ? '/dashboard' : '/branches'} />;
  return (
    <LinearGradient
      colors={[C.primary, '#0F4A3C', C.bg]}
      locations={[0, 0.4, 1]}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={{ flex: 1 }}
    >
      <View pointerEvents="none" style={s.orb} />
      <View
        pointerEvents="none"
        style={[
          s.orb,
          {
            width: 430,
            height: 430,
            bottom: -180,
            right: -130,
            top: undefined,
            left: undefined,
          },
        ]}
      />
      <SafeAreaView style={{ flex: 1 }}>
        <KeyboardAvoidingView
          style={{ flex: 1 }}
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        >
          <ScrollView
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={s.loginScroll}
          >
            <View style={s.loginCard}>
              <Row style={{ justifyContent: 'space-between' }}>
                <T
                  variant="caption"
                  color={C.muted}
                  style={{ letterSpacing: 1.6 }}
                >
                  CASHIER WORKSPACE
                </T>
                <Badge>Demo</Badge>
              </Row>
              <View
                style={{ alignItems: 'center', gap: 12, marginVertical: 8 }}
              >
                <Image
                  source={require('../../assets/branding/ayos-logo.png')}
                  style={{ width: 76, height: 76 }}
                />
                <T variant="h1" color={C.primary}>
                  Ayos Negosyo
                </T>
                <T color={C.muted}>Welcome back. Let’s get to business.</T>
              </View>
              <View style={{ height: 1, backgroundColor: C.border }} />
              <Field
                label="Email/Username"
                placeholder="Enter your email or username"
                icon="account-outline"
                value={username}
                onChangeText={setUsername}
                autoCapitalize="none"
                autoCorrect={false}
                error={errors.username}
              />
              <Field
                label="Password"
                placeholder="Enter your password"
                icon="lock-outline"
                value={password}
                onChangeText={setPassword}
                secureTextEntry={!visible}
                autoCapitalize="none"
                error={errors.password}
                onSubmitEditing={login}
                trailing={
                  <IconButton
                    icon={visible ? 'eye-off-outline' : 'eye-outline'}
                    label={visible ? 'Hide password' : 'Show password'}
                    onPress={() => setVisible(!visible)}
                  />
                }
              />
              <Row style={{ justifyContent: 'space-between' }}>
                <T variant="small">Remember Me</T>
                <Switch
                  accessibilityLabel="Remember Me"
                  value={remember}
                  onValueChange={setRemember}
                  trackColor={{ false: '#D8DFE2', true: C.primary }}
                  thumbColor={C.white}
                />
              </Row>
              <View
                style={{
                  backgroundColor: '#F8FAFA',
                  borderWidth: 1,
                  borderColor: C.border,
                  borderRadius: 7,
                  paddingHorizontal: 12,
                }}
              >
                <Check
                  checked={verified}
                  onChange={setVerified}
                  label="I'm ready to try the demo"
                  hint="Local demonstration verification"
                />
              </View>
              {errors.verification && (
                <T variant="small" color={C.danger}>
                  {errors.verification}
                </T>
              )}
              {errors.login && (
                <T accessibilityRole="alert" variant="small" color={C.danger}>
                  {errors.login}
                </T>
              )}
              <Button
                label={loading ? 'Signing in...' : 'Login to Dashboard'}
                icon="arrow-right"
                loading={loading}
                onPress={login}
              />
              <View style={s.credentials}>
                <Row style={{ justifyContent: 'space-between' }}>
                  <T variant="label" color={C.primary}>
                    Your demo account
                  </T>
                  <Icon name="flask-outline" color={C.primary} size={18} />
                </Row>
                <T variant="small">{DEMO_CREDENTIALS.username}</T>
                <T variant="small">Password: {DEMO_CREDENTIALS.password}</T>
                <Button
                  label="Use demo credentials"
                  variant="secondary"
                  onPress={() => {
                    setUsername(DEMO_CREDENTIALS.username);
                    setPassword(DEMO_CREDENTIALS.password);
                    setVerified(true);
                    setErrors({});
                  }}
                />
              </View>
              <T
                variant="caption"
                color={C.muted}
                style={{ textAlign: 'center' }}
              >
                Developed by: Monte Carlo Technologies
              </T>
            </View>
            <T
              variant="caption"
              color="#D7E8E2"
              style={{ textAlign: 'center', marginTop: 18 }}
            >
              A familiar workflow. A little more mobile.
            </T>
          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </LinearGradient>
  );
}

export function BranchesScreen() {
  const { data, loggedIn, selectBranch, logout, reset, confirm } = useDemo();
  const { width } = useWindowDimensions();
  if (!loggedIn) return <Redirect href="/" />;
  return (
    <LinearGradient colors={['#F8FBFA', '#EAF3EF']} style={{ flex: 1 }}>
      <SafeAreaView style={{ flex: 1 }}>
        <ScrollView
          contentContainerStyle={{
            flexGrow: 1,
            justifyContent: 'center',
            alignItems: 'center',
            padding: width < 600 ? 20 : 40,
            gap: 30,
          }}
        >
          <Logo />
          <View style={{ alignItems: 'center', gap: 12, maxWidth: 560 }}>
            <Badge>AYOS NEGOSYO • DEMO</Badge>
            <T
              variant="h1"
              style={{ textAlign: 'center', fontSize: width < 600 ? 27 : 32 }}
            >
              Choose a branch to continue
            </T>
            <T color={C.muted} style={{ textAlign: 'center' }}>
              Your transactions, room bookings, and expenses will follow the
              branch you select.
            </T>
            <T variant="small" color={C.muted}>
              Signed in as <T variant="label">{CASHIER.name}</T> · Cashier
            </T>
          </View>
          <View
            style={{
              width: '100%',
              maxWidth: 760,
              flexDirection: width >= 600 ? 'row' : 'column',
              gap: 20,
            }}
          >
            {data.branches.map((branch) => (
              <Pressable
                key={branch.id}
                accessibilityRole="button"
                accessibilityLabel={`Enter ${branch.name}`}
                onPress={() => {
                  selectBranch(branch.id);
                  router.replace('/dashboard');
                }}
                style={({ pressed }) => [
                  s.branchCard,
                  pressed && {
                    borderColor: C.teal,
                    transform: [{ translateY: -2 }],
                  },
                ]}
              >
                <View style={s.shopIcon}>
                  <Icon name="storefront-outline" size={32} color={C.primary} />
                </View>
                <T variant="h2">{branch.name}</T>
                <T
                  variant="small"
                  color={C.muted}
                  style={{ textAlign: 'center', minHeight: 40 }}
                >
                  {branch.address}
                </T>
                <Row style={{ marginTop: 8 }}>
                  <T variant="label" color={C.primary}>
                    Enter branch
                  </T>
                  <Icon name="arrow-right" color={C.primary} size={19} />
                </Row>
              </Pressable>
            ))}
          </View>
          <Row>
            <Button
              label="Back to Login"
              icon="logout"
              variant="ghost"
              onPress={() => {
                logout();
                router.replace('/');
              }}
            />
            <Button
              label="Reset demo data"
              icon="restore"
              variant="ghost"
              onPress={async () => {
                if (
                  await confirm(
                    'Reset demo data?',
                    'Restore all sample transactions, bookings, stock, and expenses?',
                    'Reset demo',
                  )
                )
                  reset();
              }}
            />
          </Row>
          <T variant="caption" color={C.muted}>
            Developed by: Monte Carlo Technologies
          </T>
        </ScrollView>
      </SafeAreaView>
    </LinearGradient>
  );
}
const s = StyleSheet.create({
  orb: {
    position: 'absolute',
    width: 500,
    height: 500,
    borderRadius: 300,
    borderWidth: 1,
    borderColor: '#FFFFFF10',
    top: -200,
    left: -150,
    backgroundColor: '#FFFFFF03',
  },
  loginScroll: {
    flexGrow: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
    paddingVertical: 36,
  },
  loginCard: {
    width: '100%',
    maxWidth: 440,
    backgroundColor: C.white,
    borderRadius: 12,
    padding: 28,
    gap: 18,
    ...shadow,
  },
  credentials: {
    padding: 14,
    backgroundColor: C.mint,
    borderRadius: 8,
    gap: 5,
  },
  branchCard: {
    flex: 1,
    backgroundColor: C.white,
    borderWidth: 1,
    borderColor: C.border,
    borderRadius: 22,
    padding: 30,
    alignItems: 'center',
    gap: 13,
    ...shadow,
  },
  shopIcon: {
    width: 68,
    height: 68,
    borderRadius: 20,
    backgroundColor: C.mint,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
});
