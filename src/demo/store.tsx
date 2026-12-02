import {
  createContext,
  Dispatch,
  ReactNode,
  SetStateAction,
  useContext,
  useEffect,
  useState,
} from 'react';
import { View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Badge, Button, Logo, Row, Sheet, T, TotalsRow } from '@/ui/primitives';
import { C } from '@/ui/theme';
import { createDemoData } from './fixtures';
import {
  amount,
  bookingReceipt,
  bookingTotals,
  Branch,
  calculateCart,
  Cart,
  CASHIER,
  DEMO_NOW,
  DemoData,
  emptyCart,
  money,
  Receipt,
  Transaction,
  uid,
} from './model';

type Confirmation = {
  title: string;
  message: string;
  action: string;
  danger?: boolean;
  resolve: (confirmed: boolean) => void;
};
type DemoContextValue = {
  data: DemoData;
  setData: Dispatch<SetStateAction<DemoData>>;
  cart: Cart;
  setCart: Dispatch<SetStateAction<Cart>>;
  loggedIn: boolean;
  setLoggedIn: (value: boolean) => void;
  branchId: string | null;
  branch?: Branch;
  selectBranch: (id: string) => void;
  logout: () => void;
  reset: () => void;
  dirty: boolean;
  setDirty: (value: boolean) => void;
  confirm: (
    title: string,
    message: string,
    action?: string,
    danger?: boolean,
  ) => Promise<boolean>;
  notify: (message: string) => void;
  preview: (receipt: Receipt) => void;
  record: (receipt: Receipt) => void;
  queueReceipt: (receipt: Receipt) => void;
  checkoutCart: () => string | undefined;
  holdCart: () => void;
};
const DemoContext = createContext<DemoContextValue | null>(null);
export function useDemo() {
  const value = useContext(DemoContext);
  if (!value) throw new Error('DemoProvider is missing');
  return value;
}

export function DemoProvider({ children }: { children: ReactNode }) {
  const { width } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const [data, setData] = useState(createDemoData);
  const [cart, setCart] = useState(emptyCart);
  const [loggedIn, setLoggedIn] = useState(false);
  const [branchId, setBranchId] = useState<string | null>(null);
  const [dirty, setDirty] = useState(false);
  const [confirmation, setConfirmation] = useState<Confirmation | null>(null);
  const [receipt, setReceipt] = useState<Receipt | null>(null);
  const [receiptFeedback, setReceiptFeedback] = useState('');
  const [toast, setToast] = useState('');
  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(''), 4500);
      return () => clearTimeout(timer);
    }
  }, [toast]);
  const branch = data.branches.find((b) => b.id === branchId);
  function confirm(
    title: string,
    message: string,
    action = 'Continue',
    danger = false,
  ) {
    return new Promise<boolean>((resolve) =>
      setConfirmation({ title, message, action, danger, resolve }),
    );
  }
  function resolveConfirmation(value: boolean) {
    confirmation?.resolve(value);
    setConfirmation(null);
  }
  function selectBranch(id: string) {
    setBranchId(id);
    setCart(emptyCart());
    setDirty(false);
  }
  function reset() {
    setData(createDemoData());
    setCart(emptyCart());
    setDirty(false);
    setReceipt(null);
    setToast('Demo data reset to the original sample.');
  }
  function logout() {
    setLoggedIn(false);
    setBranchId(null);
    setData(createDemoData());
    setCart(emptyCart());
    setDirty(false);
    setReceipt(null);
    setToast('');
  }
  function record(next: Receipt) {
    setData((d) => ({ ...d, receipts: [next, ...d.receipts] }));
    setReceipt(next);
    setReceiptFeedback('');
  }
  function queueReceipt(next: Receipt) {
    setReceiptFeedback('Added to the demo Print Queue.');
    setData((d) => ({
      ...d,
      queue: [
        { id: uid('PRINT'), receipt: next, status: 'Queued' },
        ...d.queue,
      ],
    }));
    setToast('Added to the demo Print Queue.');
  }
  function holdCart() {
    if (!cart.lines.length || !branchId) return;
    setData((d) => ({
      ...d,
      held: [
        ...d.held,
        {
          id: uid('HOLD'),
          branchId,
          cart: {
            ...cart,
            lines: cart.lines.map((l) => ({ ...l })),
            payments: cart.payments.map((p) => ({ ...p })),
          },
        },
      ],
    }));
    setCart(emptyCart());
    setToast('Transaction held. Resume it from Held Transactions in POS.');
  }
  function checkoutCart() {
    if (!branchId || !cart.lines.length)
      return 'Add at least one product to your cart.';
    if (
      cart.lines.some(
        (l) =>
          l.quantity >
          (data.products.find((p) => p.id === l.productId)?.stock ?? 0),
      )
    )
      return 'Some items exceed available stock. Please adjust quantities.';
    const total = calculateCart(cart, data.products);
    const staff = data.staff.find((s) => s.id === cart.staffId);
    if ((cart.mode === 'Credit' || cart.orderedBy === 'Staff Member') && !staff)
      return 'Select a staff member for this order.';
    if (cart.mode === 'Sale') {
      if (total.paid < total.total)
        return `Payment is insufficient. Add ${money(total.outstanding)} to continue.`;
      if (
        cart.payments.some(
          (p) =>
            amount(p.amount) > 0 && p.method !== 'Cash' && !p.reference.trim(),
        )
      )
        return 'Enter a reference for each non-cash payment.';
      if (
        cart.payments
          .filter((p) => p.method !== 'Cash')
          .reduce((s, p) => s + amount(p.amount), 0) > total.total
      )
        return 'Non-cash payments cannot exceed the grand total.';
    }
    const id = uid(cart.mode === 'Credit' ? 'CREDIT' : 'SALE');
    const lines = cart.lines.map((l) => {
      const p = data.products.find((p) => p.id === l.productId)!;
      return {
        productId: p.id,
        name: p.name,
        quantity: l.quantity,
        price: p.price,
      };
    });
    const transaction: Transaction = {
      id,
      branchId,
      date: DEMO_NOW,
      kind: cart.mode,
      customer:
        staff && (cart.mode === 'Credit' || cart.orderedBy === 'Staff Member')
          ? staff.name
          : cart.customer || 'Walk-in customer',
      total: total.total,
      lines,
      payments:
        cart.mode === 'Credit'
          ? []
          : cart.payments.filter((p) => amount(p.amount) > 0),
    };
    setData((d) => ({
      ...d,
      transactions: [transaction, ...d.transactions],
      products: d.products.map((p) => ({
        ...p,
        stock:
          p.stock -
          (cart.lines.find((l) => l.productId === p.id)?.quantity ?? 0),
      })),
    }));
    const next: Receipt = {
      id,
      branchId,
      title:
        cart.mode === 'Credit' ? 'Employee Credit Voucher' : 'Sales Receipt',
      date: DEMO_NOW,
      total: total.total,
      lines: [
        {
          label: cart.mode === 'Credit' ? 'Credited employee' : 'Ordered by',
          value: transaction.customer,
        },
        ...lines.map((l) => ({
          label: `${l.quantity} × ${l.name}`,
          value: money(l.quantity * l.price),
        })),
        { label: 'Subtotal', value: money(total.subtotal) },
        {
          label: 'Product discounts',
          value: `-${money(total.productDiscount)}`,
        },
        {
          label: `${cart.discountType} discount`,
          value: `-${money(total.typeDiscount)}`,
        },
        { label: 'Other discount', value: `-${money(total.otherDiscount)}` },
        { label: 'Promo discount', value: `-${money(total.promoDiscount)}` },
        { label: 'Service charge', value: money(total.serviceCharge) },
        ...(cart.mode === 'Sale'
          ? [
              ...transaction.payments.map((p) => ({
                label: `${p.method}${p.reference ? ` · ${p.reference}` : ''}`,
                value: money(amount(p.amount)),
              })),
              { label: 'Change', value: money(total.change) },
            ]
          : [{ label: 'Outstanding credit', value: money(total.total) }]),
      ],
      note:
        cart.mode === 'Credit'
          ? 'Demo employee credit recorded locally. No payment collected.'
          : 'Thank you for choosing Ayos Negosyo.',
    };
    setCart(emptyCart());
    record(next);
    setToast(
      cart.mode === 'Credit'
        ? 'Employee credit recorded successfully.'
        : 'Checkout successful. Receipt is ready.',
    );
  }
  return (
    <DemoContext.Provider
      value={{
        data,
        setData,
        cart,
        setCart,
        loggedIn,
        setLoggedIn,
        branchId,
        branch,
        selectBranch,
        logout,
        reset,
        dirty,
        setDirty,
        confirm,
        notify: setToast,
        preview: (next) => {
          setReceiptFeedback('');
          setReceipt(next);
        },
        record,
        queueReceipt,
        checkoutCart,
        holdCart,
      }}
    >
      {children}
      <Sheet
        visible={!!confirmation}
        title={confirmation?.title || ''}
        onClose={() => resolveConfirmation(false)}
        narrow
        footer={
          <>
            <Button
              label="Keep working"
              variant="secondary"
              onPress={() => resolveConfirmation(false)}
            />
            <Button
              label={confirmation?.action || 'Continue'}
              variant={confirmation?.danger ? 'danger' : 'primary'}
              onPress={() => resolveConfirmation(true)}
            />
          </>
        }
      >
        <T>{confirmation?.message}</T>
      </Sheet>
      <Sheet
        visible={!!receipt}
        title={receipt?.title || 'Receipt preview'}
        subtitle="Demo receipt · local preview"
        onClose={() => setReceipt(null)}
        footer={
          <>
            <Button
              label="Close"
              variant="secondary"
              onPress={() => setReceipt(null)}
            />
            <Button
              label="Queue Print"
              icon="printer-outline"
              variant="secondary"
              onPress={() => receipt && queueReceipt(receipt)}
            />
            <Button
              label="Print Now"
              icon="printer-check"
              onPress={() => {
                setReceiptFeedback(
                  'Print simulation complete. No printer was contacted.',
                );
                setToast(
                  'Print simulation complete. No printer was contacted.',
                );
              }}
            />
          </>
        }
      >
        {receipt && (
          <View
            style={{
              backgroundColor: C.white,
              padding: 24,
              borderRadius: 8,
              gap: 14,
              borderWidth: 1,
              borderColor: C.border,
            }}
          >
            <Logo />
            <T variant="h3">
              {data.branches.find((b) => b.id === receipt.branchId)?.name}
            </T>
            <Badge>DEMO • {receipt.id}</Badge>
            {!!receiptFeedback && (
              <T accessibilityRole="alert" variant="small" color={C.primary}>
                {receiptFeedback}
              </T>
            )}
            <T variant="caption" color={C.muted}>
              {new Date(receipt.date).toLocaleString('en-PH', {
                timeZone: 'Asia/Manila',
              })}
            </T>
            <View
              style={{
                borderTopWidth: 1,
                borderStyle: 'dashed',
                borderColor: C.border,
                paddingTop: 12,
              }}
            >
              {receipt.lines.map((line, i) => (
                <TotalsRow key={i} label={line.label} value={line.value} />
              ))}
            </View>
            <TotalsRow label="Total" value={money(receipt.total)} strong />
            {receipt.note && (
              <T variant="small" color={C.muted}>
                {receipt.note}
              </T>
            )}
            <T variant="caption" color={C.muted}>
              Cashier: {CASHIER.name} · For interface review only
            </T>
          </View>
        )}
      </Sheet>
      {!!toast && (
        <View
          pointerEvents="box-none"
          style={{
            position: 'absolute',
            bottom: width < 1024 ? 88 + insets.bottom : 24,
            left: 16,
            right: 16,
            alignItems: 'center',
            zIndex: 9999,
          }}
        >
          <View
            accessibilityRole="alert"
            style={{
              maxWidth: 560,
              backgroundColor: C.nav,
              paddingHorizontal: 20,
              paddingVertical: 14,
              borderRadius: 10,
            }}
          >
            <Row>
              <T color={C.white} style={{ flex: 1 }}>
                {toast}
              </T>
              <Button
                label="Dismiss"
                variant="ghost"
                tint={C.teal}
                onPress={() => setToast('')}
              />
            </Row>
          </View>
        </View>
      )}
    </DemoContext.Provider>
  );
}

export function createBookingReceipt(
  data: DemoData,
  bookingId: string,
  title: string,
) {
  const booking = data.bookings.find((b) => b.id === bookingId)!;
  return bookingReceipt(data, booking, title);
}
export function expenseReceipt(data: DemoData, expenseId: string): Receipt {
  const e = data.expenses.find((e) => e.id === expenseId)!;
  return {
    id: e.voucher,
    branchId: e.branchId,
    title: 'Expense Voucher',
    date: `${e.date}T14:00:00+08:00`,
    total: e.amount,
    lines: [
      { label: 'Description', value: e.description },
      { label: 'Category', value: e.category },
      {
        label: 'Expense Made By',
        value: data.staff.find((s) => s.id === e.staffId)?.name || '',
      },
      { label: 'Status', value: e.status },
    ],
    note: e.reason,
  };
}
export { bookingTotals };
