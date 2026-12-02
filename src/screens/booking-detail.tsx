import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { View, useWindowDimensions } from 'react-native';
import {
  amount,
  BookingDraft,
  bookingReceipt,
  bookingTotals,
  CASHIER,
  DEMO_CREDENTIALS,
  DEMO_DATE,
  DEMO_NOW,
  displayDate,
  expectedCheckout,
  money,
  newBookingDraft,
  OrderItem,
  Product,
  ROOM_STATUS,
  uid,
} from '@/demo/model';
import {
  appendOrder,
  cancelBooking,
  cancelOrder,
  checkoutBooking,
  transferBooking,
} from '@/demo/mutations';
import { useDemo } from '@/demo/store';
import { BookingFormFields, validateBooking } from '@/ui/booking-form';
import {
  Badge,
  Button,
  Empty,
  Field,
  Heading,
  Icon,
  IconButton,
  Page,
  Panel,
  Row,
  Segments,
  Select,
  Sheet,
  T,
  TotalsRow,
} from '@/ui/primitives';
import { C, contentWidth } from '@/ui/theme';
import { ProductPicker } from './pos';

type Action = {
  kind: 'transfer' | 'cancel' | 'checkout' | 'cancel-order' | 'cancel-item';
  slipId?: string;
  itemId?: string;
};
export function BookingDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const demo = useDemo();
  const { data, branchId, setDirty } = demo;
  const booking = data.bookings.find(
    (b) => b.id === id && b.branchId === branchId,
  );
  const room = data.rooms.find((r) => r.id === booking?.roomId);
  const { width } = useWindowDimensions();
  const wide = contentWidth(width) >= 900;
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState<BookingDraft>(
    booking?.draft || newBookingDraft(),
  );
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [printMode, setPrintMode] = useState('Print Now');
  const [orderOpen, setOrderOpen] = useState(false);
  const [orderView, setOrderView] = useState('Products');
  const [selected, setSelected] = useState<Record<string, number>>({});
  const [customItems, setCustomItems] = useState<OrderItem[]>([]);
  const [customName, setCustomName] = useState('');
  const [customPrice, setCustomPrice] = useState('');
  const [customQuantity, setCustomQuantity] = useState('1');
  const [customStation, setCustomStation] = useState('Counter');
  const [orderNotes, setOrderNotes] = useState('');
  const [orderError, setOrderError] = useState('');
  const [action, setAction] = useState<Action | null>(null);
  const [targetRoom, setTargetRoom] = useState('');
  const [approval, setApproval] = useState('');
  const [transactBy, setTransactBy] = useState(CASHIER.id);
  const [notes, setNotes] = useState('');
  const [actionError, setActionError] = useState('');
  const [method, setMethod] = useState('Cash');
  const [settlement, setSettlement] = useState('');
  const [reference, setReference] = useState('');
  useEffect(() => () => setDirty(false), [setDirty]);
  if (!booking || !room)
    return (
      <Page>
        <Empty
          title="Booking not found"
          description="This booking does not belong to the active branch."
        />
        <Button
          label="Back to Booking Board"
          onPress={() => router.replace('/booking-board')}
        />
      </Page>
    );
  const active = booking.status === 'Active';
  const reserved = booking.status === 'Reserved';
  const ongoing = active || reserved;
  const totals = bookingTotals(editing ? { ...booking, draft } : booking, room);
  const end = new Date(expectedCheckout(booking)).getTime();
  const diff = end - new Date(DEMO_NOW).getTime();
  const duration = (milliseconds: number) =>
    `${Math.floor(Math.abs(milliseconds) / 3600000)}h ${Math.floor(Math.abs(milliseconds) / 60000) % 60}m`;
  const statusLabel = active ? room.status : booking.status;
  const roomColor = ongoing
    ? ROOM_STATUS[room.status].color
    : booking.status === 'Cancelled'
      ? C.danger
      : C.primary;
  function openAction(next: Action) {
    setAction(next);
    setApproval('');
    setTransactBy(CASHIER.id);
    setNotes('');
    setTargetRoom('');
    setActionError('');
    setMethod('Cash');
    setSettlement(String(totals.balance));
    setReference('');
  }
  function print(title: string) {
    const receipt = bookingReceipt(data, booking!, title);
    if (printMode === 'Queue Print') demo.queueReceipt(receipt);
    else demo.preview(receipt);
  }
  async function discardEdit() {
    if (
      !demo.dirty ||
      (await demo.confirm(
        'Discard changes?',
        'Keep the saved guest and booking details?',
        'Discard changes',
        true,
      ))
    ) {
      setEditing(false);
      setDirty(false);
      setErrors({});
    }
  }
  function saveEdit() {
    const nextErrors = validateBooking(draft, reserved, true);
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length) return;
    demo.setData((d) => ({
      ...d,
      bookings: d.bookings.map((b) =>
        b.id === id
          ? {
              ...b,
              draft,
              checkIn: `${draft.date}T${draft.late ? draft.lateTime : draft.time}:00+08:00`,
            }
          : b,
      ),
    }));
    setDirty(false);
    setEditing(false);
    demo.notify('Booking details saved. Bill updated.');
  }
  function addProduct(p: Product) {
    if ((selected[p.id] || 0) >= p.stock) {
      demo.notify('Available stock reached.');
      return;
    }
    setSelected((s) => ({ ...s, [p.id]: (s[p.id] || 0) + 1 }));
  }
  const selectedItems: OrderItem[] = [
    ...Object.entries(selected)
      .filter(([, quantity]) => quantity > 0)
      .map(([productId, quantity]) => {
        const p = data.products.find((p) => p.id === productId)!;
        return {
          id: uid('ITEM'),
          productId,
          name: p.name,
          quantity,
          price: p.price,
          station: p.station,
          cancelled: false,
        };
      }),
    ...customItems,
  ];
  function addCustom() {
    if (
      !customName.trim() ||
      amount(customPrice) <= 0 ||
      !Number.isInteger(Number(customQuantity)) ||
      Number(customQuantity) < 1
    ) {
      setOrderError('Enter a charge name, positive price, and whole quantity.');
      return;
    }
    setCustomItems((items) => [
      ...items,
      {
        id: uid('CHARGE'),
        name: customName,
        price: amount(customPrice),
        quantity: Number(customQuantity),
        station: customStation as 'Kitchen' | 'Counter',
        cancelled: false,
      },
    ]);
    setCustomName('');
    setCustomPrice('');
    setCustomQuantity('1');
    setOrderError('');
  }
  async function closeOrder() {
    if (
      !selectedItems.length ||
      (await demo.confirm(
        'Discard room order?',
        'The selected items have not been added to the booking.',
        'Discard',
        true,
      ))
    )
      setOrderOpen(false);
  }
  function saveOrder(queue = false) {
    if (!selectedItems.length) {
      setOrderError('Select products or add a charge first.');
      return;
    }
    if (
      selectedItems.some(
        (i) =>
          i.productId &&
          i.quantity >
            (data.products.find((p) => p.id === i.productId)?.stock || 0),
      )
    ) {
      setOrderError('Some quantities exceed available stock.');
      return;
    }
    const result = appendOrder(data, id, selectedItems, orderNotes);
    demo.setData(result.data);
    setOrderOpen(false);
    demo.record(result.receipt);
    if (queue) demo.queueReceipt(result.receipt);
    demo.notify('Order slip created and added to the room bill.');
  }
  function submitAction() {
    if (!action) return;
    if (action.kind !== 'checkout') {
      if (approval !== DEMO_CREDENTIALS.approval) {
        setActionError(`Use demo Void Password: ${DEMO_CREDENTIALS.approval}`);
        return;
      }
      if (!transactBy) {
        setActionError('Select Transact By.');
        return;
      }
      if (action.kind !== 'transfer' && !notes.trim()) {
        setActionError('A cancellation reason is required in Notes.');
        return;
      }
    }
    const audit = `${notes || 'Room transfer'} · Transact By: ${data.staff.find((s) => s.id === transactBy)?.name}`;
    if (action.kind === 'transfer') {
      if (
        !data.rooms.some(
          (r) =>
            r.id === targetRoom &&
            r.branchId === branchId &&
            r.status === 'Available',
        )
      ) {
        setActionError('Select an available room.');
        return;
      }
      const result = transferBooking(data, id, targetRoom, audit);
      demo.setData(result.data);
      demo.record(result.receipt);
      demo.notify('Room transferred. Both room statuses updated.');
    } else if (action.kind === 'cancel') {
      const result = cancelBooking(data, id, audit);
      demo.setData(result.data);
      demo.record(result.receipt);
      demo.notify(
        reserved
          ? 'Reservation cancelled and kept in history.'
          : 'Booking cancelled. Room moved to Housekeeping.',
      );
    } else if (
      action.kind === 'cancel-order' ||
      action.kind === 'cancel-item'
    ) {
      const next = cancelOrder(
        data,
        id,
        action.slipId!,
        action.kind === 'cancel-item' ? action.itemId : undefined,
        audit,
      );
      demo.setData(next);
      demo.record({
        ...bookingReceipt(
          next,
          next.bookings.find((b) => b.id === id)!,
          'Order Cancellation Receipt',
        ),
        note: audit,
      });
      demo.notify('Cancellation recorded. Stock and bill updated.');
    } else {
      if (amount(settlement) < totals.balance) {
        setActionError(
          `Payment is insufficient. Remaining balance: ${money(totals.balance - amount(settlement))}.`,
        );
        return;
      }
      if (method !== 'Cash' && !reference.trim()) {
        setActionError('Enter the payment reference.');
        return;
      }
      if (method !== 'Cash' && amount(settlement) > totals.balance) {
        setActionError('Non-cash settlement must equal the balance.');
        return;
      }
      const result = checkoutBooking(
        data,
        id,
        method as 'Cash' | 'Card' | 'GCash' | 'Other',
        reference,
      );
      demo.setData(result.data);
      demo.record({
        ...result.receipt,
        lines: [
          ...result.receipt.lines,
          { label: 'Settlement method', value: method },
          { label: 'Tendered', value: money(amount(settlement)) },
          {
            label: 'Change',
            value: money(Math.max(0, amount(settlement) - totals.balance)),
          },
        ],
      });
      demo.notify('Check-out complete. Room moved to Housekeeping.');
    }
    setAction(null);
  }
  const actionTitle =
    action?.kind === 'transfer'
      ? 'Transfer Room'
      : action?.kind === 'checkout'
        ? 'Check Out'
        : action?.kind === 'cancel-order'
          ? 'Cancel Order Slip'
          : action?.kind === 'cancel-item'
            ? 'Cancel Item'
            : reserved
              ? 'Cancel Reservation'
              : 'Cancel Booking';
  return (
    <Page>
      <Button
        label="Go Back to Booking Board"
        icon="arrow-left"
        variant="ghost"
        style={{ alignSelf: 'flex-start' }}
        onPress={async () => {
          if (
            !editing ||
            !demo.dirty ||
            (await demo.confirm(
              'Discard unsaved changes?',
              'Your booking edits have not been saved.',
              'Discard',
              true,
            ))
          ) {
            setDirty(false);
            router.replace('/booking-board');
          }
        }}
      />
      <Heading
        title={`Room ${room.number}`}
        eyebrow={booking.id}
        description={`${booking.draft.guest} · ${demo.branch?.name}`}
        action={
          <Badge
            color={roomColor}
            background={
              active || reserved ? ROOM_STATUS[room.status].soft : C.mint
            }
          >
            {statusLabel}
          </Badge>
        }
      />
      <View
        style={{
          flexDirection: wide ? 'row' : 'column',
          gap: 20,
          alignItems: 'flex-start',
        }}
      >
        <View style={{ width: wide ? 270 : '100%', gap: 18 }}>
          <Panel style={{ backgroundColor: roomColor, borderColor: roomColor }}>
            <Icon name="bed-double-outline" size={44} color="#FFFFFFBA" />
            <T variant="caption" color="#FFFFFFCC">
              ROOM NO.
            </T>
            <T
              variant="h1"
              color={C.white}
              style={{ fontSize: 48, lineHeight: 56 }}
            >
              {room.number}
            </T>
            <T color={C.white}>
              {room.type} · {statusLabel}
            </T>
          </Panel>
          {active && (
            <>
              <Button
                label="CHECK-OUT"
                icon="logout"
                onPress={() => openAction({ kind: 'checkout' })}
              />
              <Button
                label="TRANSFER ROOM"
                icon="swap-horizontal"
                variant="secondary"
                onPress={() => openAction({ kind: 'transfer' })}
              />
            </>
          )}
          {reserved && (
            <Button
              label="Start Check-in"
              icon="login"
              onPress={() => {
                const updated = {
                  ...booking,
                  status: 'Active' as const,
                  checkIn: DEMO_NOW,
                  draft: {
                    ...booking.draft,
                    date: DEMO_DATE,
                    time: '14:00',
                    late: false,
                  },
                };
                const next = {
                  ...data,
                  bookings: data.bookings.map((b) =>
                    b.id === id ? updated : b,
                  ),
                  rooms: data.rooms.map((r) =>
                    r.id === room.id
                      ? { ...r, status: 'Occupied' as const }
                      : r,
                  ),
                };
                demo.setData(next);
                demo.record(bookingReceipt(next, updated, 'Check-in Receipt'));
                demo.notify('Reservation checked in successfully.');
              }}
            />
          )}
          {ongoing && (
            <Button
              label={reserved ? 'Cancel Reservation' : 'Cancel Booking'}
              icon="close-circle-outline"
              variant="danger"
              onPress={() => openAction({ kind: 'cancel' })}
            />
          )}
          <Panel title="Bill summary">
            <TotalsRow label="Room charges" value={money(totals.roomCharge)} />
            <TotalsRow
              label="Additional guests"
              value={money(totals.extraGuest)}
            />
            <TotalsRow
              label="Guest type discount"
              value={`−${money(totals.typeDiscount)}`}
            />
            <TotalsRow
              label="Other discount"
              value={`−${money(totals.otherDiscount)}`}
            />
            <TotalsRow
              label="Promo discount"
              value={`−${money(totals.promoDiscount)}`}
            />
            <TotalsRow label="Orders & charges" value={money(totals.orders)} />
            <TotalsRow label="Total bill" value={money(totals.total)} strong />
            <TotalsRow label="Paid" value={money(booking.paid)} />
            <TotalsRow
              label="Balance"
              value={money(totals.balance)}
              color={C.primary}
            />
          </Panel>
        </View>
        <View
          style={{
            flex: wide ? 1 : undefined,
            width: wide ? undefined : '100%',
            minWidth: 0,
            gap: 20,
          }}
        >
          <Panel
            title={editing ? 'Edit Booking' : 'Booking Details'}
            action={
              ongoing && !editing ? (
                <Button
                  label="Edit"
                  icon="pencil-outline"
                  variant="secondary"
                  onPress={() => {
                    setDraft({
                      ...booking.draft,
                      seniors: booking.draft.seniors.map((s) => ({ ...s })),
                    });
                    setEditing(true);
                    setErrors({});
                  }}
                />
              ) : undefined
            }
          >
            {editing ? (
              <>
                <BookingFormFields
                  draft={draft}
                  room={room}
                  errors={errors}
                  onChange={(next) => {
                    setDraft(next);
                    setDirty(true);
                  }}
                />
                <Row>
                  <Button
                    label="Save Changes"
                    icon="content-save-outline"
                    onPress={saveEdit}
                  />
                  <Button
                    label="Discard changes"
                    variant="secondary"
                    onPress={discardEdit}
                  />
                </Row>
              </>
            ) : (
              <>
                <TotalsRow label="Guest Name" value={booking.draft.guest} />
                <TotalsRow label="Guest Count" value={booking.draft.guests} />
                <TotalsRow label="Guest Type" value={booking.draft.guestType} />
                <TotalsRow
                  label="Check-in"
                  value={displayDate(booking.checkIn)}
                />
                <TotalsRow
                  label="Expected checkout"
                  value={displayDate(expectedCheckout(booking))}
                />
                <TotalsRow
                  label="Hours Availed"
                  value={`${booking.draft.hours} hours`}
                />
                <View
                  style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12 }}
                >
                  {[
                    {
                      label: 'Remaining time',
                      value: !active
                        ? reserved
                          ? 'Not started'
                          : 'Closed'
                        : room.status === 'Freeze Hours'
                          ? 'Paused'
                          : diff >= 0
                            ? duration(diff)
                            : `${duration(diff)} overdue`,
                    },
                    {
                      label: 'Time consumed',
                      value: reserved
                        ? '0h 0m'
                        : duration(
                            Math.min(
                              new Date(DEMO_NOW).getTime() -
                                new Date(booking.checkIn).getTime(),
                              booking.status === 'Completed'
                                ? booking.draft.hours * 3600000
                                : Infinity,
                            ),
                          ),
                    },
                    {
                      label: 'Total rated hours',
                      value: `${booking.draft.hours} hours`,
                    },
                  ].map((stat) => (
                    <View
                      key={stat.label}
                      style={{
                        flex: 1,
                        minWidth: 120,
                        backgroundColor: '#F2F7F5',
                        borderRadius: 8,
                        padding: 13,
                        gap: 7,
                      }}
                    >
                      <T variant="caption" color={C.muted}>
                        {stat.label}
                      </T>
                      <T variant="label" color={C.primary}>
                        {stat.value}
                      </T>
                    </View>
                  ))}
                </View>
                <T variant="caption" color={C.muted}>
                  Timers use the fixed demo clock: Dec 18, 2026 · 2:00 PM.
                </T>
                {booking.draft.seniors.map((s, i) => (
                  <T key={i} variant="small">
                    Senior/PWD: {s.name} · ID {s.id}
                  </T>
                ))}
                <View
                  style={{
                    padding: 14,
                    backgroundColor: C.bg,
                    borderRadius: 8,
                    gap: 5,
                  }}
                >
                  <T variant="label">Notes</T>
                  <T variant="small" color={C.muted}>
                    {booking.cancellation ||
                      booking.draft.notes ||
                      'No notes for this booking.'}
                  </T>
                </View>
                {booking.transfers.map((transfer, i) => (
                  <T key={i} variant="small" color={C.muted}>
                    {transfer}
                  </T>
                ))}
              </>
            )}
          </Panel>
          <Panel
            title="Order Slips & Charges"
            subtitle="Room orders stay with this booking"
            action={
              active ? (
                <Button
                  label="Add Order / Charge"
                  icon="plus"
                  onPress={() => {
                    setSelected({});
                    setCustomItems([]);
                    setOrderNotes('');
                    setOrderError('');
                    setOrderView('Products');
                    setOrderOpen(true);
                  }}
                />
              ) : undefined
            }
          >
            {!booking.orders.length && (
              <Empty
                title="No room orders yet"
                description={
                  active
                    ? 'Add a meal, beverage, or additional charge.'
                    : 'No items were added to this booking.'
                }
                icon="receipt-text-outline"
              />
            )}
            {booking.orders.map((slip) => (
              <View
                key={slip.id}
                style={{
                  borderWidth: 1,
                  borderColor: C.border,
                  borderRadius: 9,
                  padding: 14,
                  gap: 10,
                }}
              >
                <Row style={{ justifyContent: 'space-between' }}>
                  <T variant="label">{slip.id}</T>
                  <Badge
                    color={
                      slip.items.every((i) => i.cancelled)
                        ? C.danger
                        : C.primary
                    }
                  >
                    {slip.items.every((i) => i.cancelled)
                      ? 'Cancelled'
                      : 'Open'}
                  </Badge>
                </Row>
                {slip.items.map((item) => (
                  <View
                    key={item.id}
                    style={{
                      borderBottomWidth: 1,
                      borderColor: C.border,
                      paddingBottom: 8,
                      gap: 6,
                    }}
                  >
                    <Row style={{ flexWrap: 'nowrap', gap: 6 }}>
                      <View style={{ flex: 1 }}>
                        <T
                          variant="small"
                          style={
                            item.cancelled
                              ? {
                                  textDecorationLine: 'line-through',
                                  color: C.muted,
                                }
                              : {}
                          }
                        >
                          {item.quantity} × {item.name}
                        </T>
                        <T variant="caption" color={C.muted}>
                          {item.station} · {money(item.price)} each
                          {item.cancelled ? ' · Cancelled' : ''}
                        </T>
                      </View>
                      <T variant="label">{money(item.price * item.quantity)}</T>
                      {active && !item.cancelled && (
                        <IconButton
                          icon="close"
                          label={`Cancel item ${item.name}`}
                          color={C.danger}
                          onPress={() =>
                            openAction({
                              kind: 'cancel-item',
                              slipId: slip.id,
                              itemId: item.id,
                            })
                          }
                        />
                      )}
                    </Row>
                    {item.reason && (
                      <T variant="caption" color={C.danger}>
                        {item.reason}
                      </T>
                    )}
                  </View>
                ))}
                <T variant="caption" color={C.muted}>
                  {slip.notes}
                </T>
                <Row>
                  <Button
                    label="Preview slip"
                    variant="secondary"
                    icon="file-document-outline"
                    onPress={() =>
                      demo.preview({
                        id: slip.id,
                        title: 'Room Order Slip',
                        branchId: booking.branchId,
                        date: slip.date,
                        total: slip.items
                          .filter((i) => !i.cancelled)
                          .reduce((s, i) => s + i.quantity * i.price, 0),
                        lines: [
                          { label: 'Room', value: room.number },
                          ...slip.items.map((i) => ({
                            label: `${i.quantity} × ${i.name}${i.cancelled ? ' (Cancelled)' : ''}`,
                            value: money(
                              i.cancelled ? 0 : i.quantity * i.price,
                            ),
                          })),
                        ],
                        note: slip.notes,
                      })
                    }
                  />
                  {active && slip.items.some((i) => !i.cancelled) && (
                    <Button
                      label="Cancel order slip"
                      variant="ghost"
                      onPress={() =>
                        openAction({ kind: 'cancel-order', slipId: slip.id })
                      }
                    />
                  )}
                </Row>
              </View>
            ))}
          </Panel>
          <Panel title="Receipts & printing">
            <Segments
              options={['Print Now', 'Queue Print']}
              value={printMode}
              onChange={setPrintMode}
            />
            <Row>
              <Button
                label="Billing Receipt"
                icon="receipt-text-outline"
                variant="secondary"
                onPress={() => print('Billing Receipt')}
              />
              <Button
                label="Print Check-in"
                icon="printer-outline"
                variant="secondary"
                onPress={() => print('Check-in Receipt')}
              />
              {booking.status === 'Completed' && (
                <Button
                  label="Print Check Out"
                  icon="printer-outline"
                  variant="secondary"
                  onPress={() => print('Check Out Receipt')}
                />
              )}
              {!!booking.transfers.length && (
                <Button
                  label="Transfer Receipt"
                  variant="secondary"
                  onPress={() =>
                    demo.preview({
                      ...bookingReceipt(data, booking, 'Room Transfer Receipt'),
                      note: booking.transfers.at(-1),
                    })
                  }
                />
              )}
              {booking.status === 'Cancelled' && (
                <Button
                  label="Cancellation Receipt"
                  variant="secondary"
                  onPress={() => print('Cancellation Receipt')}
                />
              )}
            </Row>
          </Panel>
        </View>
      </View>
      <Sheet
        visible={orderOpen}
        title={`Add Order / Charge · Room ${room.number}`}
        onClose={closeOrder}
        footer={
          <>
            <Button label="Cancel" variant="secondary" onPress={closeOrder} />
            <Button
              label="Add Order & Queue Print"
              variant="secondary"
              onPress={() => saveOrder(true)}
            />
            <Button
              label="Add Order"
              icon="check"
              onPress={() => saveOrder()}
            />
          </>
        }
      >
        <Segments
          options={['Products', 'Custom charge']}
          value={orderView}
          onChange={setOrderView}
        />
        {orderView === 'Products' ? (
          <ProductPicker onAdd={addProduct} selected={selected} compact />
        ) : (
          <Panel title="Additional Charge">
            <Field
              label="Item Name *"
              value={customName}
              onChangeText={setCustomName}
            />
            <Select
              label="Type"
              value={customStation}
              onChange={setCustomStation}
              options={['Kitchen', 'Counter'].map((value) => ({
                value,
                label: value,
              }))}
            />
            <Field
              label="Price (₱) *"
              value={customPrice}
              onChangeText={setCustomPrice}
              keyboardType="decimal-pad"
            />
            <Field
              label="Quantity *"
              value={customQuantity}
              onChangeText={setCustomQuantity}
              keyboardType="number-pad"
            />
            <Button
              label="Add charge to order"
              variant="secondary"
              onPress={addCustom}
            />
          </Panel>
        )}
        <Panel title="Selected items">
          {!selectedItems.length && <T color={C.muted}>No items selected.</T>}
          {Object.entries(selected)
            .filter(([, q]) => q > 0)
            .map(([pid, q]) => (
              <Row
                key={pid}
                style={{ justifyContent: 'space-between', gap: 0 }}
              >
                <T style={{ flex: 1 }}>
                  {data.products.find((p) => p.id === pid)?.name}
                </T>
                <IconButton
                  icon="minus"
                  label={`Decrease room order ${pid}`}
                  onPress={() =>
                    setSelected((s) => ({ ...s, [pid]: Math.max(0, q - 1) }))
                  }
                />
                <T>{q}</T>
                <IconButton
                  icon="plus"
                  label={`Increase room order ${pid}`}
                  onPress={() =>
                    addProduct(data.products.find((p) => p.id === pid)!)
                  }
                />
              </Row>
            ))}
          {customItems.map((i) => (
            <Row key={i.id}>
              <T style={{ flex: 1 }}>
                {i.quantity} × {i.name}
              </T>
              <T>{money(i.quantity * i.price)}</T>
              <IconButton
                icon="close"
                label={`Remove charge ${i.name}`}
                onPress={() =>
                  setCustomItems((items) =>
                    items.filter((item) => item.id !== i.id),
                  )
                }
              />
            </Row>
          ))}
          <TotalsRow
            label="Order total"
            value={money(
              selectedItems.reduce((s, i) => s + i.price * i.quantity, 0),
            )}
            strong
          />
        </Panel>
        <Field
          label="Order notes"
          value={orderNotes}
          onChangeText={setOrderNotes}
          placeholder="Kitchen instructions, room delivery..."
          multiline
        />
        {!!orderError && (
          <T accessibilityRole="alert" color={C.danger}>
            {orderError}
          </T>
        )}
      </Sheet>
      <Sheet
        visible={!!action}
        title={actionTitle}
        subtitle={`Room ${room.number} · ${booking.draft.guest}`}
        onClose={() => setAction(null)}
        footer={
          <>
            <Button
              label="Keep booking"
              variant="secondary"
              onPress={() => setAction(null)}
            />
            <Button
              label={
                action?.kind === 'checkout'
                  ? 'Confirm Check Out'
                  : action?.kind === 'transfer'
                    ? 'Transfer'
                    : 'Confirm Cancellation'
              }
              variant={action?.kind.includes('cancel') ? 'danger' : 'primary'}
              onPress={submitAction}
            />
          </>
        }
      >
        {action?.kind === 'checkout' ? (
          <>
            <Panel title="Final billing">
              <TotalsRow
                label="Room & guest charges"
                value={money(totals.roomCharge + totals.extraGuest)}
              />
              <TotalsRow
                label="Discounts"
                value={`−${money(totals.typeDiscount + totals.otherDiscount + totals.promoDiscount)}`}
              />
              <TotalsRow
                label="Orders & charges"
                value={money(totals.orders)}
              />
              <TotalsRow
                label="Total bill"
                value={money(totals.total)}
                strong
              />
              <TotalsRow label="Previously paid" value={money(booking.paid)} />
              <TotalsRow
                label="Amount to settle"
                value={money(totals.balance)}
                strong
              />
            </Panel>
            <Select
              label="Payment method"
              value={method}
              onChange={setMethod}
              options={['Cash', 'Card', 'GCash', 'Other'].map((value) => ({
                value,
                label: value,
              }))}
            />
            <Field
              label="Amount tendered (₱)"
              value={settlement}
              onChangeText={setSettlement}
              keyboardType="decimal-pad"
            />
            <Field
              label={`Payment reference${method === 'Cash' ? ' (optional)' : ' *'}`}
              value={reference}
              onChangeText={setReference}
            />
            <TotalsRow
              label="Change"
              value={money(Math.max(0, amount(settlement) - totals.balance))}
            />
            <T variant="small" color={C.muted}>
              Confirming completes this booking and sends the room to
              Housekeeping.
            </T>
          </>
        ) : (
          <>
            {action?.kind === 'transfer' ? (
              <>
                <Select
                  label="Select Available Room *"
                  value={targetRoom}
                  onChange={setTargetRoom}
                  options={data.rooms
                    .filter(
                      (r) =>
                        r.branchId === branchId && r.status === 'Available',
                    )
                    .map((r) => ({
                      value: r.id,
                      label: `Room ${r.number} · ${r.type}`,
                    }))}
                />
                <T variant="small" color={C.muted}>
                  The target room’s configured demo rate applies. The previous
                  room moves to Housekeeping.
                </T>
              </>
            ) : (
              <T>
                {action?.kind === 'cancel'
                  ? reserved
                    ? 'Cancel this reservation and release the room? The record stays in Booking History.'
                    : 'Cancel this booking and its active orders? The room moves to Housekeeping and the booking stays in history.'
                  : 'Cancel the selected order or item? Its stock will be returned and the room bill will be recalculated.'}
              </T>
            )}
            <Field
              label="Void Password *"
              value={approval}
              onChangeText={setApproval}
              secureTextEntry
              placeholder="Demo approval password"
            />
            <T variant="caption" color={C.muted}>
              Demo approval value: {DEMO_CREDENTIALS.approval}
            </T>
            <Select
              label="Transact By *"
              value={transactBy}
              onChange={setTransactBy}
              searchable
              options={data.staff.map((s) => ({ value: s.id, label: s.name }))}
            />
            <Field
              label={
                action?.kind === 'transfer'
                  ? 'Notes'
                  : 'Notes / Cancellation reason *'
              }
              value={notes}
              onChangeText={setNotes}
              multiline
              placeholder="Reason and operational notes"
            />
          </>
        )}
        {!!actionError && (
          <T accessibilityRole="alert" color={C.danger}>
            {actionError}
          </T>
        )}
      </Sheet>
    </Page>
  );
}
