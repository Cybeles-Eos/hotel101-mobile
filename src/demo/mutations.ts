import {
  Booking,
  BookingDraft,
  bookingReceipt,
  bookingTotals,
  DEMO_NOW,
  DemoData,
  OrderItem,
  Receipt,
  uid,
} from './model';

export function createBooking(
  data: DemoData,
  roomId: string,
  draft: BookingDraft,
  reserve: boolean,
) {
  const room = data.rooms.find((r) => r.id === roomId)!;
  const booking: Booking = {
    id: uid('BK'),
    branchId: room.branchId,
    roomId,
    status: reserve ? 'Reserved' : 'Active',
    draft,
    checkIn: `${draft.date}T${draft.late && !reserve ? draft.lateTime : draft.time}:00+08:00`,
    orders: [],
    paid: 0,
    transfers: [],
  };
  const next = {
    ...data,
    rooms: data.rooms.map((r) =>
      r.id === roomId
        ? {
            ...r,
            status: reserve ? ('Reserved' as const) : ('Occupied' as const),
          }
        : r,
    ),
    bookings: [booking, ...data.bookings],
  };
  return {
    data: next,
    booking,
    receipt: bookingReceipt(
      next,
      booking,
      reserve ? 'Reservation Confirmation' : 'Check-in Receipt',
    ),
  };
}
export function appendOrder(
  data: DemoData,
  bookingId: string,
  items: OrderItem[],
  notes: string,
) {
  const booking = data.bookings.find((b) => b.id === bookingId)!;
  const room = data.rooms.find((r) => r.id === booking.roomId)!;
  const slip = { id: uid('OS'), date: DEMO_NOW, items, notes };
  const next: DemoData = {
    ...data,
    bookings: data.bookings.map((b) =>
      b.id === bookingId ? { ...b, orders: [...b.orders, slip] } : b,
    ),
    products: data.products.map((p) => ({
      ...p,
      stock:
        p.stock -
        items
          .filter((i) => i.productId === p.id)
          .reduce((sum, i) => sum + i.quantity, 0),
    })),
  };
  const receipt: Receipt = {
    id: slip.id,
    title: 'Room Order Slip',
    branchId: booking.branchId,
    date: DEMO_NOW,
    total: items.reduce((s, i) => s + i.price * i.quantity, 0),
    lines: [
      { label: 'Room', value: room.number },
      { label: 'Guest', value: booking.draft.guest },
      ...items.map((i) => ({
        label: `${i.quantity} × ${i.name}`,
        value: `${i.station} · ₱${(i.price * i.quantity).toFixed(2)}`,
      })),
    ],
    note: notes,
  };
  return { data: next, receipt };
}
export function cancelOrder(
  data: DemoData,
  bookingId: string,
  slipId: string,
  itemId: string | undefined,
  reason: string,
) {
  const booking = data.bookings.find((b) => b.id === bookingId)!;
  const affected = booking.orders
    .find((s) => s.id === slipId)!
    .items.filter((i) => !i.cancelled && (!itemId || i.id === itemId));
  return {
    ...data,
    products: data.products.map((p) => ({
      ...p,
      stock:
        p.stock +
        affected
          .filter((i) => i.productId === p.id)
          .reduce((sum, i) => sum + i.quantity, 0),
    })),
    bookings: data.bookings.map((b) =>
      b.id === bookingId
        ? {
            ...b,
            orders: b.orders.map((s) =>
              s.id === slipId
                ? {
                    ...s,
                    items: s.items.map((i) =>
                      affected.some((a) => a.id === i.id)
                        ? { ...i, cancelled: true, reason }
                        : i,
                    ),
                  }
                : s,
            ),
          }
        : b,
    ),
  };
}
export function cancelBooking(
  data: DemoData,
  bookingId: string,
  reason: string,
) {
  const booking = data.bookings.find((b) => b.id === bookingId)!;
  let next = data;
  booking.orders.forEach((slip) => {
    next = cancelOrder(next, bookingId, slip.id, undefined, reason);
  });
  next = {
    ...next,
    bookings: next.bookings.map((b) =>
      b.id === bookingId
        ? { ...b, status: 'Cancelled', cancellation: reason }
        : b,
    ),
    rooms: next.rooms.map((r) =>
      r.id === booking.roomId
        ? {
            ...r,
            status:
              booking.status === 'Reserved' ? 'Available' : 'Housekeeping',
          }
        : r,
    ),
  };
  return {
    data: next,
    receipt: bookingReceipt(
      next,
      next.bookings.find((b) => b.id === bookingId)!,
      booking.status === 'Reserved'
        ? 'Reservation Cancellation Receipt'
        : 'Booking Cancellation Receipt',
    ),
  };
}
export function transferBooking(
  data: DemoData,
  bookingId: string,
  targetId: string,
  note: string,
) {
  const booking = data.bookings.find((b) => b.id === bookingId)!;
  const oldRoom = data.rooms.find((r) => r.id === booking.roomId)!;
  const targetRoom = data.rooms.find((r) => r.id === targetId)!;
  const transfer = `Room ${oldRoom.number} → ${targetRoom.number} · ${note}`;
  const next: DemoData = {
    ...data,
    bookings: data.bookings.map((b) =>
      b.id === bookingId
        ? { ...b, roomId: targetId, transfers: [...b.transfers, transfer] }
        : b,
    ),
    rooms: data.rooms.map((r) =>
      r.id === booking.roomId
        ? {
            ...r,
            status:
              booking.status === 'Reserved' ? 'Available' : 'Housekeeping',
          }
        : r.id === targetId
          ? { ...r, status: oldRoom.status }
          : r,
    ),
  };
  return {
    data: next,
    receipt: {
      ...bookingReceipt(
        next,
        next.bookings.find((b) => b.id === bookingId)!,
        'Room Transfer Receipt',
      ),
      note: transfer,
    },
  };
}
export function checkoutBooking(
  data: DemoData,
  bookingId: string,
  method: 'Cash' | 'Card' | 'GCash' | 'Other',
  reference: string,
) {
  const booking = data.bookings.find((b) => b.id === bookingId)!;
  const total = bookingTotals(
    booking,
    data.rooms.find((r) => r.id === booking.roomId),
  ).total;
  const completed = { ...booking, status: 'Completed' as const, paid: total };
  const next: DemoData = {
    ...data,
    bookings: data.bookings.map((b) => (b.id === bookingId ? completed : b)),
    rooms: data.rooms.map((r) =>
      r.id === booking.roomId ? { ...r, status: 'Housekeeping' } : r,
    ),
    transactions: [
      {
        id: uid('ROOM-SALE'),
        branchId: booking.branchId,
        date: DEMO_NOW,
        kind: 'Booking',
        customer: booking.draft.guest,
        total,
        lines: booking.orders
          .flatMap((s) => s.items)
          .filter((i) => !i.cancelled && i.productId)
          .map((i) => ({
            productId: i.productId!,
            name: i.name,
            quantity: i.quantity,
            price: i.price,
          })),
        payments: [
          {
            id: uid('PAY'),
            method,
            amount: String(Math.max(0, total - booking.paid)),
            reference,
          },
        ],
      },
      ...data.transactions,
    ],
  };
  return {
    data: next,
    receipt: bookingReceipt(next, completed, 'Check Out Receipt'),
  };
}
