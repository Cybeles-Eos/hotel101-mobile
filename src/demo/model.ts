export const DEMO_NOW = '2026-12-18T14:00:00+08:00';
export const DEMO_DATE = '2026-12-18';
export const DEMO_CREDENTIALS = {
  username: 'cashier@ayos.demo',
  password: 'Cashier123!',
  approval: 'DEMO123',
};
export const CASHIER = {
  id: 'cashier-1',
  name: 'Maria Santos',
  initials: 'MS',
  role: 'Cashier',
};
export const MONTHS = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];
export type Branch = {
  id: string;
  name: string;
  address: string;
  short: string;
};
export type Product = {
  id: string;
  branchId: string;
  name: string;
  category: string;
  price: number;
  stock: number;
  icon: string;
  color: string;
  station: 'Kitchen' | 'Counter';
};
export type CartLine = {
  productId: string;
  quantity: number;
  discount: number;
};
export type Payment = {
  id: string;
  method: 'Cash' | 'Card' | 'GCash' | 'Other';
  amount: string;
  reference: string;
};
export type DiscountType = 'Regular' | 'Senior Citizen' | 'PWD';
export const DISCOUNT_RATES: Record<DiscountType, number> = {
  Regular: 0,
  'Senior Citizen': 10,
  PWD: 10,
};
export type Cart = {
  lines: CartLine[];
  mode: 'Sale' | 'Credit';
  promo: string;
  serviceCharge: string;
  otherDiscount: string;
  otherType: 'Percent' | 'Fixed Amount';
  discountType: DiscountType;
  orderedBy: 'Customer' | 'Staff Member';
  customer: string;
  staffId: string;
  payments: Payment[];
};
export const emptyCart = (): Cart => ({
  lines: [],
  mode: 'Sale',
  promo: '',
  serviceCharge: '0',
  otherDiscount: '0',
  otherType: 'Percent',
  discountType: 'Regular',
  orderedBy: 'Customer',
  customer: '',
  staffId: '',
  payments: [{ id: 'payment-1', method: 'Cash', amount: '', reference: '' }],
});
export const hasCartChanges = (cart: Cart) =>
  JSON.stringify(cart) !== JSON.stringify(emptyCart());
export type RoomStatus =
  | 'Available'
  | 'Occupied'
  | 'Reserved'
  | 'Grace period'
  | 'Freeze Hours'
  | 'Maintenance'
  | 'Housekeeping';
export const ROOM_STATUS: Record<
  RoomStatus,
  { color: string; soft: string; icon: string }
> = {
  Available: { color: '#2DA35C', soft: '#E5F5EB', icon: 'door-open' },
  Occupied: { color: '#D65353', soft: '#FBEAEA', icon: 'bed-double-outline' },
  Reserved: { color: '#AE05BA', soft: '#F7E7FA', icon: 'calendar-clock' },
  'Grace period': { color: '#B78008', soft: '#FFF5D9', icon: 'timer-sand' },
  'Freeze Hours': { color: '#E96D1D', soft: '#FFF0E5', icon: 'snowflake' },
  Maintenance: { color: '#734536', soft: '#F2E9E5', icon: 'tools' },
  Housekeeping: { color: '#4F86F7', soft: '#EAF0FF', icon: 'broom' },
};
export type Room = {
  id: string;
  branchId: string;
  number: string;
  type: string;
  status: RoomStatus;
  notes: string;
};
export type SeniorRow = { name: string; id: string };
export type BookingDraft = {
  guest: string;
  guests: string;
  guestType: DiscountType;
  promo: string;
  otherDiscount: string;
  date: string;
  time: string;
  late: boolean;
  lateTime: string;
  hours: number;
  seniors: SeniorRow[];
  notes: string;
};
export type OrderItem = {
  id: string;
  productId?: string;
  name: string;
  quantity: number;
  price: number;
  station: 'Kitchen' | 'Counter';
  cancelled: boolean;
  reason?: string;
};
export type OrderSlip = {
  id: string;
  items: OrderItem[];
  date: string;
  notes: string;
};
export type Booking = {
  id: string;
  branchId: string;
  roomId: string;
  status: 'Active' | 'Reserved' | 'Completed' | 'Cancelled';
  draft: BookingDraft;
  checkIn: string;
  orders: OrderSlip[];
  paid: number;
  cancellation?: string;
  transfers: string[];
};
export type Transaction = {
  id: string;
  branchId: string;
  date: string;
  kind: 'Sale' | 'Credit' | 'Booking';
  total: number;
  customer: string;
  lines: { productId: string; name: string; quantity: number; price: number }[];
  payments: Payment[];
};
export type Expense = {
  id: string;
  branchId: string;
  date: string;
  description: string;
  amount: number;
  category: string;
  staffId: string;
  voucher: string;
  status: 'Active' | 'Voided';
  reason?: string;
};
export type Receipt = {
  id: string;
  branchId: string;
  title: string;
  date: string;
  lines: { label: string; value: string }[];
  total: number;
  note?: string;
};
export type PrintJob = {
  id: string;
  receipt: Receipt;
  status: 'Queued' | 'Printed';
};
export type DemoData = {
  branches: Branch[];
  products: Product[];
  staff: { id: string; name: string; role: string }[];
  rooms: Room[];
  bookings: Booking[];
  transactions: Transaction[];
  expenses: Expense[];
  held: { id: string; branchId: string; cart: Cart }[];
  queue: PrintJob[];
  receipts: Receipt[];
};
export const money = (value: number) =>
  `₱${value.toLocaleString('en-PH', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
export const round = (n: number) =>
  Math.round((n + Number.EPSILON) * 100) / 100;
export const amount = (value: string) =>
  Math.max(0, Number.isFinite(Number(value)) ? Number(value) : 0);
export const uid = (prefix: string) =>
  `${prefix}-${Date.now().toString(36).toUpperCase()}-${Math.random().toString(36).slice(2, 5).toUpperCase()}`;
export const displayDate = (value: string) =>
  new Date(value).toLocaleString('en-PH', {
    timeZone: 'Asia/Manila',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
export const dayOf = (iso: string) => iso.slice(0, 10);
export const isDate = (value: string) =>
  /^\d{4}-\d{2}-\d{2}$/.test(value) &&
  Number.isFinite(new Date(`${value}T00:00:00Z`).getTime()) &&
  new Date(`${value}T00:00:00Z`).toISOString().slice(0, 10) === value;
export function cartLineTotals(line: CartLine, product: Product) {
  const subtotal = round(product.price * line.quantity);
  const discount = round(
    (subtotal * Math.min(100, amount(String(line.discount)))) / 100,
  );
  return { subtotal, discount, total: round(subtotal - discount) };
}
export function calculateCart(cart: Cart, products: Product[]) {
  const subtotal = round(
    cart.lines.reduce(
      (sum, line) =>
        sum +
        (products.find((p) => p.id === line.productId)?.price ?? 0) *
          line.quantity,
      0,
    ),
  );
  const productDiscount = round(
    cart.lines.reduce((sum, line) => {
      const product = products.find((p) => p.id === line.productId);
      return sum + (product ? cartLineTotals(line, product).discount : 0);
    }, 0),
  );
  let remaining = round(subtotal - productDiscount);
  const typeDiscount = round(
    (remaining * DISCOUNT_RATES[cart.discountType]) / 100,
  );
  remaining = round(remaining - typeDiscount);
  const otherDiscount = round(
    Math.min(
      remaining,
      cart.otherType === 'Percent'
        ? (remaining * Math.min(100, amount(cart.otherDiscount))) / 100
        : amount(cart.otherDiscount),
    ),
  );
  remaining = round(remaining - otherDiscount);
  const promoDiscount = cart.promo === 'AYOS10' ? round(remaining * 0.1) : 0;
  const serviceCharge = round(amount(cart.serviceCharge));
  const total = round(remaining - promoDiscount + serviceCharge);
  const paid = round(
    cart.payments.reduce((sum, p) => sum + amount(p.amount), 0),
  );
  return {
    subtotal,
    productDiscount,
    typeDiscount,
    otherDiscount,
    promoDiscount,
    serviceCharge,
    total,
    paid,
    change: round(Math.max(0, paid - total)),
    outstanding: round(Math.max(0, total - paid)),
  };
}
export const roomRate = (hours: number, type = 'Standard') =>
  (({ 3: 450, 12: 1100, 24: 1800 })[hours] ?? 450) +
  (type === 'Deluxe' ? 200 : 0);
export function bookingTotals(
  booking: Pick<Booking, 'draft' | 'orders' | 'paid'>,
  room?: Room,
) {
  const roomCharge = roomRate(booking.draft.hours, room?.type);
  const extraGuest = Math.max(0, amount(booking.draft.guests) - 2) * 150;
  const base = roomCharge + extraGuest;
  const typeDiscount = round(
    (base * DISCOUNT_RATES[booking.draft.guestType]) / 100,
  );
  const otherDiscount = round(
    ((base - typeDiscount) *
      Math.min(100, amount(booking.draft.otherDiscount))) /
      100,
  );
  const promoDiscount =
    booking.draft.promo.toUpperCase() === 'AYOS10'
      ? round((base - typeDiscount - otherDiscount) * 0.1)
      : 0;
  const orders = round(
    booking.orders
      .flatMap((s) => s.items)
      .filter((i) => !i.cancelled)
      .reduce((s, i) => s + i.quantity * i.price, 0),
  );
  const total = round(
    base - typeDiscount - otherDiscount - promoDiscount + orders,
  );
  return {
    roomCharge,
    extraGuest,
    typeDiscount,
    otherDiscount,
    promoDiscount,
    orders,
    total,
    balance: round(Math.max(0, total - booking.paid)),
  };
}
export const expectedCheckout = (booking: Booking) =>
  new Date(
    new Date(booking.checkIn).getTime() + booking.draft.hours * 3600000,
  ).toISOString();
export function bookingReceipt(
  data: DemoData,
  booking: Booking,
  title: string,
): Receipt {
  const room = data.rooms.find((r) => r.id === booking.roomId);
  const totals = bookingTotals(booking, room);
  return {
    id: uid('RCPT'),
    branchId: booking.branchId,
    title,
    date: DEMO_NOW,
    lines: [
      { label: 'Booking', value: booking.id },
      { label: 'Room', value: room?.number ?? '' },
      { label: 'Guest', value: booking.draft.guest },
      { label: 'Check-in', value: displayDate(booking.checkIn) },
      {
        label: 'Expected checkout',
        value: displayDate(expectedCheckout(booking)),
      },
      { label: 'Hours availed', value: `${booking.draft.hours} hours` },
      { label: 'Room charges', value: money(totals.roomCharge) },
      { label: 'Extra guests', value: money(totals.extraGuest) },
      {
        label: 'Discounts',
        value: `-${money(totals.typeDiscount + totals.otherDiscount + totals.promoDiscount)}`,
      },
      { label: 'Orders & charges', value: money(totals.orders) },
      { label: 'Paid', value: money(booking.paid) },
      { label: 'Balance', value: money(totals.balance) },
    ],
    total: totals.total,
    note: booking.cancellation || booking.draft.notes,
  };
}
export const newBookingDraft = (): BookingDraft => ({
  guest: '',
  guests: '2',
  guestType: 'Regular',
  promo: '',
  otherDiscount: '0',
  date: DEMO_DATE,
  time: '14:00',
  late: false,
  lateTime: '12:00',
  hours: 3,
  seniors: [],
  notes: '',
});
