import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { LinearGradient } from 'expo-linear-gradient';
import { ComponentProps, ReactNode, useState } from 'react';
import {
  ActivityIndicator,
  Image,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TextInputProps,
  TextProps,
  View,
  ViewStyle,
  useWindowDimensions,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { C, Fonts, shadow } from './theme';

export function Icon({
  name,
  size = 21,
  color = C.muted,
}: {
  name: string;
  size?: number;
  color?: string;
}) {
  return (
    <MaterialCommunityIcons
      name={name as ComponentProps<typeof MaterialCommunityIcons>['name']}
      size={size}
      color={color}
    />
  );
}
export function T({
  children,
  variant = 'body',
  color,
  style,
  ...props
}: TextProps & {
  variant?:
    'body' | 'small' | 'caption' | 'label' | 'h1' | 'h2' | 'h3' | 'amount';
  color?: string;
}) {
  return (
    <Text
      {...props}
      style={[s.text, s[variant], color ? { color } : undefined, style]}
    >
      {children}
    </Text>
  );
}
export function Button({
  label,
  onPress,
  variant = 'primary',
  icon,
  disabled,
  loading,
  style,
  testID,
  tint,
}: {
  label: string;
  onPress: () => void;
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger';
  icon?: string;
  disabled?: boolean;
  loading?: boolean;
  style?: ViewStyle;
  testID?: string;
  tint?: string;
}) {
  const foreground =
    tint ||
    (variant === 'primary' || variant === 'danger'
      ? C.white
      : variant === 'ghost'
        ? C.muted
        : C.primary);
  const content = (
    <>
      {loading ? (
        <ActivityIndicator size="small" color={foreground} />
      ) : icon ? (
        <Icon name={icon} color={foreground} size={19} />
      ) : null}
      <T
        variant="label"
        color={foreground}
        style={{ textAlign: 'center', flexShrink: 1 }}
      >
        {label}
      </T>
    </>
  );
  return (
    <Pressable
      testID={testID}
      accessibilityRole="button"
      accessibilityLabel={label}
      disabled={disabled || loading}
      onPress={onPress}
      style={({ pressed }) => [
        s.button,
        variant === 'secondary' && s.secondary,
        variant === 'danger' && { backgroundColor: C.danger },
        (disabled || loading) && { opacity: 0.45 },
        pressed && { opacity: 0.78 },
        style,
      ]}
    >
      {variant === 'primary' ? (
        <LinearGradient
          colors={[C.primary, C.teal]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={s.gradientButton}
        >
          {content}
        </LinearGradient>
      ) : (
        content
      )}
    </Pressable>
  );
}
export function IconButton({
  icon,
  label,
  onPress,
  color = C.muted,
}: {
  icon: string;
  label: string;
  onPress: () => void;
  color?: string;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      style={({ pressed }) => [
        s.iconButton,
        pressed && { backgroundColor: C.mint },
      ]}
    >
      <Icon name={icon} color={color} />
    </Pressable>
  );
}
export function Badge({
  children,
  color = C.primary,
  background = C.mint,
}: {
  children: ReactNode;
  color?: string;
  background?: string;
}) {
  return (
    <View style={[s.badge, { backgroundColor: background }]}>
      <T variant="caption" color={color} style={{ fontFamily: Fonts.semibold }}>
        {children}
      </T>
    </View>
  );
}
export function Field({
  label,
  error,
  icon,
  trailing,
  style,
  ...props
}: TextInputProps & {
  label?: string;
  error?: string;
  icon?: string;
  trailing?: ReactNode;
  style?: TextInputProps['style'];
}) {
  const [focused, setFocused] = useState(false);
  return (
    <View style={{ gap: 7, flexGrow: 1, minWidth: 0 }}>
      {label && <T variant="label">{label}</T>}
      <View
        style={[
          s.inputRow,
          focused && { borderColor: C.teal, boxShadow: '0 0 0 2px #36B39C18' },
          error && { borderColor: C.danger },
        ]}
      >
        {icon && <Icon name={icon} size={20} />}
        <TextInput
          {...props}
          accessibilityLabel={
            props.accessibilityLabel || label || props.placeholder
          }
          placeholderTextColor="#95A0A8"
          onFocus={(e) => {
            setFocused(true);
            props.onFocus?.(e);
          }}
          onBlur={(e) => {
            setFocused(false);
            props.onBlur?.(e);
          }}
          style={[
            s.input,
            props.multiline && { minHeight: 86, textAlignVertical: 'top' },
            style,
          ]}
        />
        {trailing}
      </View>
      {error && (
        <T accessibilityRole="alert" variant="caption" color={C.danger}>
          {error}
        </T>
      )}
    </View>
  );
}
export function Check({
  checked,
  onChange,
  label,
  hint,
}: {
  checked: boolean;
  onChange: (value: boolean) => void;
  label: string;
  hint?: string;
}) {
  return (
    <Pressable
      accessibilityRole="checkbox"
      accessibilityState={{ checked }}
      accessibilityLabel={label}
      onPress={() => onChange(!checked)}
      style={s.check}
    >
      <Icon
        name={checked ? 'checkbox-marked' : 'checkbox-blank-outline'}
        color={checked ? C.primary : C.muted}
        size={24}
      />
      <View style={{ flex: 1 }}>
        <T variant="label">{label}</T>
        {hint && (
          <T variant="caption" color={C.muted}>
            {hint}
          </T>
        )}
      </View>
    </Pressable>
  );
}
export function Select({
  label,
  value,
  options,
  onChange,
  placeholder = 'Select an option',
  searchable = false,
}: {
  label?: string;
  value: string;
  options: { label: string; value: string }[];
  onChange: (value: string) => void;
  placeholder?: string;
  searchable?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState('');
  return (
    <View style={{ gap: 7, flexGrow: 1, minWidth: 0 }}>
      {label && <T variant="label">{label}</T>}
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={label || placeholder}
        onPress={() => {
          setSearch('');
          setOpen(true);
        }}
        style={s.select}
      >
        <T style={{ flex: 1 }} color={value ? C.body : C.muted}>
          {options.find((o) => o.value === value)?.label || placeholder}
        </T>
        <Icon name="chevron-down" size={19} />
      </Pressable>
      <Sheet
        visible={open}
        title={label || placeholder}
        onClose={() => setOpen(false)}
        narrow
      >
        {searchable && (
          <Field
            placeholder="Search staff..."
            value={search}
            onChangeText={setSearch}
            icon="magnify"
          />
        )}
        {options
          .filter((o) => o.label.toLowerCase().includes(search.toLowerCase()))
          .map((option) => (
            <Pressable
              accessibilityRole="button"
              key={option.value}
              onPress={() => {
                onChange(option.value);
                setOpen(false);
              }}
              style={[
                s.option,
                value === option.value && { backgroundColor: C.mint },
              ]}
            >
              <T style={{ flex: 1 }}>{option.label}</T>
              {value === option.value && (
                <Icon name="check" color={C.primary} />
              )}
            </Pressable>
          ))}
        {!options.some((o) =>
          o.label.toLowerCase().includes(search.toLowerCase()),
        ) && (
          <Empty
            title="No matches"
            description="Try a different search."
            icon="account-search-outline"
          />
        )}
      </Sheet>
    </View>
  );
}
export function Segments({
  options,
  value,
  onChange,
}: {
  options: string[];
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <View style={s.segments}>
      {options.map((option) => (
        <Pressable
          key={option}
          accessibilityRole="button"
          accessibilityLabel={option}
          accessibilityState={{ selected: value === option }}
          onPress={() => onChange(option)}
          style={[s.segment, value === option && s.segmentActive]}
        >
          <T
            variant="label"
            color={value === option ? C.primary : C.muted}
            style={{ textAlign: 'center' }}
          >
            {option}
          </T>
        </Pressable>
      ))}
    </View>
  );
}
export function Panel({
  children,
  title,
  subtitle,
  action,
  style,
}: {
  children: ReactNode;
  title?: string;
  subtitle?: string;
  action?: ReactNode;
  style?: ViewStyle;
}) {
  return (
    <View style={[s.panel, style]}>
      {title && (
        <View style={s.panelHeader}>
          <View style={{ flex: 1, gap: 4 }}>
            <T variant="h3">{title}</T>
            {subtitle && (
              <T variant="caption" color={C.muted}>
                {subtitle}
              </T>
            )}
          </View>
          {action}
        </View>
      )}
      {children}
    </View>
  );
}
export function Row({
  children,
  style,
}: {
  children: ReactNode;
  style?: ViewStyle;
}) {
  return <View style={[s.row, style]}>{children}</View>;
}
export function TotalsRow({
  label,
  value,
  strong = false,
  color,
}: {
  label: string;
  value: string;
  strong?: boolean;
  color?: string;
}) {
  return (
    <View style={[s.totalRow, strong && s.totalStrong]}>
      <T
        variant={strong ? 'h3' : 'small'}
        color={color || (strong ? C.ink : C.muted)}
        style={{ flex: 1 }}
      >
        {label}
      </T>
      <T
        variant={strong ? 'h3' : 'label'}
        color={color || (strong ? C.primary : C.body)}
      >
        {value}
      </T>
    </View>
  );
}
export function Page({
  children,
  style,
}: {
  children: ReactNode;
  style?: ViewStyle;
}) {
  const { width } = useWindowDimensions();
  return (
    <ScrollView
      keyboardShouldPersistTaps="handled"
      contentContainerStyle={[
        { padding: width < 600 ? 16 : 28, gap: 24, paddingBottom: 40 },
        style,
      ]}
    >
      {children}
    </ScrollView>
  );
}
export function Heading({
  title,
  description,
  action,
  eyebrow,
}: {
  title: string;
  description?: string;
  action?: ReactNode;
  eyebrow?: string;
}) {
  return (
    <View style={{ gap: 12 }}>
      <View
        style={{
          flexDirection: 'row',
          flexWrap: 'wrap',
          gap: 12,
          alignItems: 'center',
        }}
      >
        <View style={{ flex: 1, minWidth: 180, gap: 7 }}>
          {eyebrow && (
            <T
              variant="caption"
              color={C.primary}
              style={{ letterSpacing: 1.5, fontFamily: Fonts.semibold }}
            >
              {eyebrow.toUpperCase()}
            </T>
          )}
          <T variant="h1">{title}</T>
          {description && <T color={C.muted}>{description}</T>}
        </View>
        {action}
      </View>
    </View>
  );
}
export function Empty({
  title,
  description,
  icon = 'inbox-outline',
}: {
  title: string;
  description: string;
  icon?: string;
}) {
  return (
    <View
      style={{
        alignItems: 'center',
        justifyContent: 'center',
        paddingVertical: 36,
        paddingHorizontal: 16,
        gap: 10,
      }}
    >
      <View style={s.emptyIcon}>
        <Icon name={icon} size={29} color={C.primary} />
      </View>
      <T variant="h3" style={{ textAlign: 'center' }}>
        {title}
      </T>
      <T variant="small" color={C.muted} style={{ textAlign: 'center' }}>
        {description}
      </T>
    </View>
  );
}
export function Logo({
  inverse = false,
  compact = false,
}: {
  inverse?: boolean;
  compact?: boolean;
}) {
  return (
    <View style={{ flexDirection: 'row', gap: 10, alignItems: 'center' }}>
      <Image
        source={require('../../assets/branding/ayos-logo.png')}
        style={{
          width: compact ? 36 : 46,
          height: compact ? 36 : 46,
          borderRadius: 10,
        }}
      />
      <View>
        <T
          variant={compact ? 'label' : 'h3'}
          color={inverse ? C.white : C.primary}
        >
          Ayos Negosyo
        </T>
        <T variant="caption" color={inverse ? '#91A6AE' : C.muted}>
          Your business, simplified.
        </T>
      </View>
    </View>
  );
}
export function Sheet({
  visible,
  title,
  subtitle,
  children,
  footer,
  onClose,
  narrow = false,
}: {
  visible: boolean;
  title: string;
  subtitle?: string;
  children: ReactNode;
  footer?: ReactNode;
  onClose: () => void;
  narrow?: boolean;
}) {
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const compact = width < 600;
  // Mount portals only while open so a newly opened confirmation or picker
  // is presented above its parent form on web and native.
  if (!visible) return null;
  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
      statusBarTranslucent
    >
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={s.backdrop}
      >
        <Pressable
          style={StyleSheet.absoluteFill}
          accessibilityLabel="Close dialog"
          onPress={onClose}
        />
        <View
          accessibilityViewIsModal
          style={[
            s.sheet,
            {
              width: compact ? '100%' : '90%',
              maxWidth: compact ? undefined : narrow ? 480 : 820,
              maxHeight: compact ? '100%' : height - 48,
              paddingTop: compact ? insets.top : 0,
              paddingBottom: compact ? insets.bottom : 0,
              borderRadius: compact ? 0 : 16,
              flex: compact ? 1 : undefined,
            },
          ]}
        >
          <View style={s.sheetHeader}>
            <View style={{ flex: 1, gap: 5 }}>
              <T variant="h2">{title}</T>
              {subtitle && (
                <T variant="small" color={C.muted}>
                  {subtitle}
                </T>
              )}
            </View>
            <IconButton icon="close" label="Close" onPress={onClose} />
          </View>
          <ScrollView
            keyboardShouldPersistTaps="handled"
            style={{ flexShrink: 1 }}
            contentContainerStyle={{ padding: compact ? 20 : 24, gap: 18 }}
          >
            {children}
          </ScrollView>
          {footer && <View style={s.sheetFooter}>{footer}</View>}
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}
const s = StyleSheet.create({
  text: {
    fontFamily: Fonts.regular,
    color: C.body,
    fontSize: 14,
    lineHeight: 22,
    flexShrink: 1,
  },
  body: {},
  small: { fontSize: 13, lineHeight: 20 },
  caption: { fontSize: 11, lineHeight: 17 },
  label: { fontFamily: Fonts.semibold, fontSize: 13, lineHeight: 20 },
  h1: {
    fontFamily: Fonts.bold,
    fontSize: 27,
    lineHeight: 35,
    color: C.ink,
    letterSpacing: -0.8,
  },
  h2: {
    fontFamily: Fonts.semibold,
    fontSize: 21,
    lineHeight: 29,
    color: C.ink,
    letterSpacing: -0.4,
  },
  h3: {
    fontFamily: Fonts.semibold,
    fontSize: 16,
    lineHeight: 24,
    color: C.ink,
  },
  amount: {
    fontFamily: Fonts.bold,
    fontSize: 26,
    lineHeight: 34,
    color: C.ink,
    letterSpacing: -0.8,
    fontVariant: ['tabular-nums'],
  },
  button: {
    minHeight: 48,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    gap: 8,
    paddingHorizontal: 17,
    overflow: 'hidden',
  },
  gradientButton: {
    minHeight: 48,
    paddingHorizontal: 17,
    paddingVertical: 11,
    flexDirection: 'row',
    gap: 8,
    alignItems: 'center',
    justifyContent: 'center',
    flex: 1,
    marginHorizontal: -17,
    alignSelf: 'stretch',
  },
  secondary: {
    backgroundColor: C.white,
    borderWidth: 1,
    borderColor: C.border,
  },
  iconButton: {
    minWidth: 48,
    minHeight: 48,
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: 8,
  },
  badge: {
    alignSelf: 'flex-start',
    borderRadius: 20,
    paddingHorizontal: 9,
    paddingVertical: 4,
  },
  inputRow: {
    borderWidth: 1,
    borderColor: C.border,
    borderRadius: 7,
    backgroundColor: C.white,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    gap: 9,
  },
  input: {
    flex: 1,
    minWidth: 0,
    minHeight: 48,
    fontFamily: Fonts.regular,
    color: C.ink,
    fontSize: 14,
    paddingVertical: 12,
    outlineWidth: 0,
  },
  select: {
    minHeight: 48,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    borderWidth: 1,
    borderColor: C.border,
    borderRadius: 7,
    backgroundColor: C.white,
    gap: 8,
  },
  check: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 48 },
  segments: {
    flexDirection: 'row',
    padding: 4,
    borderRadius: 8,
    backgroundColor: '#EEF1F2',
    gap: 4,
  },
  segment: {
    flex: 1,
    minHeight: 48,
    paddingHorizontal: 8,
    paddingVertical: 9,
    borderRadius: 6,
    alignItems: 'center',
    justifyContent: 'center',
  },
  segmentActive: { backgroundColor: C.white, ...shadow },
  panel: {
    backgroundColor: C.white,
    borderWidth: 1,
    borderColor: C.border,
    borderRadius: 14,
    padding: 20,
    gap: 16,
    ...shadow,
  },
  panelHeader: {
    flexDirection: 'row',
    gap: 12,
    alignItems: 'center',
    flexWrap: 'wrap',
  },
  row: {
    flexDirection: 'row',
    gap: 12,
    alignItems: 'center',
    flexWrap: 'wrap',
  },
  totalRow: {
    flexDirection: 'row',
    gap: 12,
    justifyContent: 'space-between',
    paddingVertical: 4,
  },
  totalStrong: {
    paddingTop: 14,
    marginTop: 8,
    borderTopWidth: 1,
    borderColor: C.border,
  },
  emptyIcon: {
    width: 58,
    height: 58,
    backgroundColor: C.mint,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 18,
  },
  backdrop: {
    flex: 1,
    backgroundColor: '#0F1F2D88',
    justifyContent: 'center',
    alignItems: 'center',
  },
  sheet: { backgroundColor: C.bg, overflow: 'hidden', ...shadow },
  sheetHeader: {
    backgroundColor: C.white,
    borderBottomWidth: 1,
    borderColor: C.border,
    flexDirection: 'row',
    alignItems: 'center',
    paddingLeft: 24,
    paddingRight: 12,
    paddingVertical: 14,
    gap: 10,
  },
  sheetFooter: {
    backgroundColor: C.white,
    borderTopWidth: 1,
    borderColor: C.border,
    padding: 16,
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'flex-end',
    gap: 10,
  },
  option: {
    minHeight: 52,
    paddingHorizontal: 14,
    paddingVertical: 12,
    flexDirection: 'row',
    gap: 12,
    alignItems: 'center',
    borderRadius: 8,
  },
});
export { s as styles };
