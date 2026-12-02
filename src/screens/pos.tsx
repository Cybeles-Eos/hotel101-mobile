import { useState } from 'react';
import { Pressable, ScrollView, View, useWindowDimensions } from 'react-native';
import {
  amount,
  calculateCart,
  cartLineTotals,
  Cart,
  DEMO_NOW,
  DiscountType,
  DISCOUNT_RATES,
  money,
  Product,
  round,
  uid,
} from '@/demo/model';
import { useDemo } from '@/demo/store';
import {
  Badge,
  Button,
  Empty,
  Field,
  Heading,
  Icon,
  IconButton,
  Panel,
  Row,
  Segments,
  Select,
  Sheet,
  T,
  TotalsRow,
} from '@/ui/primitives';
import { C, contentWidth } from '@/ui/theme';

export function ProductPicker({
  onAdd,
  selected = {},
  compact = false,
}: {
  onAdd: (product: Product) => void;
  selected?: Record<string, number>;
  compact?: boolean;
}) {
  const { data, branchId } = useDemo();
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('All');
  const [gridWidth, setGridWidth] = useState(300);
  const products = data.products.filter((p) => p.branchId === branchId);
  const filtered = products.filter(
    (p) =>
      (category === 'All' ||
        p.category === category ||
        p.station === category) &&
      `${p.name} ${p.id}`.toLowerCase().includes(search.toLowerCase()),
  );
  const columns = Math.max(
    2,
    Math.floor((gridWidth + 12) / (compact ? 145 : 155)),
  );
  return (
    <View style={{ gap: 16 }}>
      <Field
        accessibilityLabel="Search products"
        placeholder="Search by name, SKU, barcode"
        icon="magnify"
        value={search}
        onChangeText={setSearch}
      />
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={{ gap: 7 }}
      >
        {[
          'All',
          ...new Set(products.map((p) => p.category)),
          ...(compact ? ['Kitchen', 'Counter'] : []),
        ].map((value) => (
          <Pressable
            key={value}
            accessibilityRole="button"
            accessibilityLabel={`Category ${value}`}
            onPress={() => setCategory(value)}
            style={{
              minHeight: 48,
              justifyContent: 'center',
              paddingHorizontal: 15,
              borderRadius: 7,
              backgroundColor: category === value ? C.primary : '#F2F5F4',
            }}
          >
            <T variant="label" color={category === value ? C.white : C.muted}>
              {value}
            </T>
          </Pressable>
        ))}
      </ScrollView>
      <View
        onLayout={(event) => setGridWidth(event.nativeEvent.layout.width)}
        style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12 }}
      >
        {filtered.map((p) => (
          <Pressable
            key={p.id}
            accessibilityRole="button"
            accessibilityLabel={`Add ${p.name}`}
            disabled={p.stock === 0}
            onPress={() => onAdd(p)}
            style={({ pressed }) => [
              {
                width: Math.floor((gridWidth - 2 - 12 * (columns - 1)) / columns),
                borderWidth: 1,
                borderColor: selected[p.id] ? C.teal : C.border,
                borderRadius: 10,
                overflow: 'hidden',
                backgroundColor: C.white,
                opacity: p.stock === 0 ? 0.48 : pressed ? 0.75 : 1,
              },
            ]}
          >
            <View
              style={{
                height: compact ? 77 : 96,
                backgroundColor: p.color,
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Icon name={p.icon} size={compact ? 37 : 43} color={C.primary} />
              {!!selected[p.id] && (
                <View style={{ position: 'absolute', top: 7, right: 7 }}>
                  <Badge>{selected[p.id]} in cart</Badge>
                </View>
              )}
            </View>
            <View style={{ padding: 12, gap: 6 }}>
              <T variant="label" style={{ minHeight: 39 }}>
                {p.name}
              </T>
              <T variant="h3" color={C.primary}>
                {money(p.price)}
              </T>
              <Row style={{ gap: 4, justifyContent: 'space-between' }}>
                <T variant="caption" color={C.muted}>
                  {p.stock ? `${p.stock} available` : 'Out of stock'}
                </T>
                <Icon name="plus-circle-outline" color={C.primary} size={19} />
              </Row>
            </View>
          </Pressable>
        ))}
      </View>
      {!filtered.length && (
        <Empty
          title="No products found"
          description="Try another product name or category."
          icon="magnify"
        />
      )}
    </View>
  );
}

export function PosScreen() {
  const demo = useDemo();
  const { data, cart, setCart, branchId, branch } = demo;
  const { width } = useWindowDimensions();
  const usable = contentWidth(width) - (width < 600 ? 32 : 56);
  const canSplit = usable >= 680;
  const [view, setView] = useState('Products + Cart');
  const [phoneView, setPhoneView] = useState('Products');
  const [promoInput, setPromoInput] = useState('');
  const [promoError, setPromoError] = useState('');
  const [error, setError] = useState('');
  const [heldOpen, setHeldOpen] = useState(false);
  const [discountsOpen, setDiscountsOpen] = useState(false);
  const split = canSplit && view === 'Products + Cart';
  const showProducts =
    split || (canSplit ? view === 'Products' : phoneView === 'Products');
  const showCart = split || (canSplit ? view === 'Cart' : phoneView === 'Cart');
  const totals = calculateCart(cart, data.products);
  const count = cart.lines.reduce((s, l) => s + l.quantity, 0);
  const held = data.held.filter((h) => h.branchId === branchId);
  function patch(update: Partial<Cart>) {
    setCart((c) => ({ ...c, ...update }));
    setError('');
  }
  function add(product: Product) {
    const line = cart.lines.find((l) => l.productId === product.id);
    if ((line?.quantity || 0) >= product.stock) {
      demo.notify('Available stock reached for this product.');
      return;
    }
    setCart((c) => ({
      ...c,
      lines: line
        ? c.lines.map((l) =>
            l.productId === product.id ? { ...l, quantity: l.quantity + 1 } : l,
          )
        : [...c.lines, { productId: product.id, quantity: 1, discount: 0 }],
    }));
  }
  function quantity(id: string, delta: number) {
    const p = data.products.find((p) => p.id === id)!;
    setCart((c) => ({
      ...c,
      lines: c.lines.map((l) =>
        l.productId === id
          ? {
              ...l,
              quantity: Math.min(p.stock, Math.max(1, l.quantity + delta)),
            }
          : l,
      ),
    }));
  }
  function applyPromo() {
    if (promoInput.trim().toUpperCase() !== 'AYOS10') {
      setPromoError('Use demo promo AYOS10 for 10% off.');
      return;
    }
    patch({ promo: 'AYOS10' });
    setPromoError('');
  }
  function checkout() {
    setError(demo.checkoutCart() || '');
  }
  async function resume(id: string) {
    if (
      cart.lines.length &&
      !(await demo.confirm(
        'Replace active cart?',
        'The active cart will be discarded before resuming the held transaction.',
        'Resume transaction',
        true,
      ))
    )
      return;
    const item = held.find((h) => h.id === id)!;
    setCart(item.cart);
    demo.setData((d) => ({ ...d, held: d.held.filter((h) => h.id !== id) }));
    setHeldOpen(false);
    setPhoneView('Cart');
    setView('Cart');
    setError('');
    demo.notify('Held transaction resumed.');
  }
  function queueOrder() {
    if (!cart.lines.length || !branchId) return;
    demo.queueReceipt({
      id: uid('POS-SLIP'),
      branchId,
      title: 'POS Order Slip · Unpaid',
      date: DEMO_NOW,
      total: totals.total,
      lines: cart.lines.map((l) => ({
        label: `${l.quantity} × ${data.products.find((p) => p.id === l.productId)?.name}`,
        value: money(
          (data.products.find((p) => p.id === l.productId)?.price || 0) *
            l.quantity,
        ),
      })),
      note: 'Unpaid order preview. Complete checkout to record a sale.',
    });
  }
  const cartPanel = (
    <Panel
      title="Cart"
      subtitle={`${count} item${count === 1 ? '' : 's'} · ${branch?.name}`}
      style={{
        flex: split ? 0.95 : undefined,
        minWidth: 0,
        padding: usable < 900 ? 16 : 20,
      }}
      action={<Badge>{cart.mode}</Badge>}
    >
      <View style={{ gap: 7 }}>
        <T variant="label">Order Type</T>
        <Segments
          options={['Sale', 'Credit']}
          value={cart.mode}
          onChange={(value) =>
            patch({
              mode: value as Cart['mode'],
              ...(value === 'Credit'
                ? { orderedBy: 'Staff Member' as const }
                : {}),
            })
          }
        />
      </View>
      {!cart.lines.length ? (
        <Empty
          title="Your cart is empty"
          description="Tap a product to start a new transaction."
          icon="cart-outline"
        />
      ) : (
        cart.lines.map((line) => {
          const p = data.products.find((p) => p.id === line.productId)!;
          return (
            <View
              key={line.productId}
              style={{
                paddingBottom: 15,
                borderBottomWidth: 1,
                borderColor: C.border,
                gap: 10,
              }}
            >
              <Row style={{ flexWrap: 'nowrap', gap: 8 }}>
                <View
                  style={{
                    width: 35,
                    height: 40,
                    borderRadius: 8,
                    backgroundColor: p.color,
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <Icon name={p.icon} size={22} color={C.primary} />
                </View>
                <View style={{ flex: 1 }}>
                  <T variant="label">{p.name}</T>
                  <T variant="caption" color={C.muted}>
                    {money(p.price)} / item
                  </T>
                </View>
                <IconButton
                  icon="trash-can-outline"
                  label={`Remove ${p.name}`}
                  color={C.danger}
                  onPress={() =>
                    patch({
                      lines: cart.lines.filter((l) => l.productId !== p.id),
                    })
                  }
                />
              </Row>
              <Row style={{ justifyContent: 'space-between', gap: 6 }}>
                <Row
                  style={{
                    gap: 0,
                    backgroundColor: '#F5F7F8',
                    borderRadius: 8,
                  }}
                >
                  <IconButton
                    icon="minus"
                    label={`Decrease ${p.name}`}
                    onPress={() => quantity(p.id, -1)}
                  />
                  <T
                    variant="label"
                    style={{ minWidth: 18, textAlign: 'center' }}
                  >
                    {line.quantity}
                  </T>
                  <IconButton
                    icon="plus"
                    label={`Increase ${p.name}`}
                    onPress={() => quantity(p.id, 1)}
                  />
                </Row>
                <T variant="label" color={C.primary}>
                  {money(cartLineTotals(line, p).total)}
                </T>
              </Row>
              <Field
                label="Product discount (%)"
                accessibilityLabel={`Product discount ${p.name}`}
                value={String(line.discount)}
                keyboardType="decimal-pad"
                onChangeText={(value) =>
                  patch({
                    lines: cart.lines.map((l) =>
                      l.productId === p.id
                        ? { ...l, discount: Math.min(100, amount(value)) }
                        : l,
                    ),
                  })
                }
              />
            </View>
          );
        })
      )}
      <View style={{ gap: 8 }}>
        <T variant="label">Promo Code</T>
        {cart.promo ? (
          <Row
            style={{
              backgroundColor: C.mint,
              borderRadius: 8,
              paddingLeft: 12,
              justifyContent: 'space-between',
            }}
          >
            <T variant="label" color={C.primary}>
              AYOS10 · 10% promo applied
            </T>
            <IconButton
              icon="close"
              label="Clear promo code"
              onPress={() => {
                patch({ promo: '' });
                setPromoInput('');
              }}
            />
          </Row>
        ) : (
          <Row style={{ alignItems: 'flex-start' }}>
            <View style={{ flex: 1 }}>
              <Field
                placeholder="Try AYOS10"
                value={promoInput}
                autoCapitalize="characters"
                onChangeText={setPromoInput}
                error={promoError}
              />
            </View>
            <Button label="Apply" variant="secondary" onPress={applyPromo} />
          </Row>
        )}
      </View>
      <Button
        label={
          discountsOpen
            ? 'Hide discounts & charges'
            : 'Discounts & service charge'
        }
        icon={discountsOpen ? 'chevron-up' : 'tune-variant'}
        variant="secondary"
        onPress={() => setDiscountsOpen(!discountsOpen)}
      />
      {discountsOpen && (
        <View
          style={{
            gap: 14,
            backgroundColor: '#F8FAF9',
            borderRadius: 8,
            padding: 12,
          }}
        >
          <Field
            label="Service Charge (₱)"
            value={cart.serviceCharge}
            keyboardType="decimal-pad"
            onChangeText={(serviceCharge) => patch({ serviceCharge })}
          />
          <Select
            label="Other Discount"
            value={cart.otherType}
            onChange={(v) => patch({ otherType: v as Cart['otherType'] })}
            options={['Percent', 'Fixed Amount'].map((value) => ({
              label: value,
              value,
            }))}
          />
          <Field
            label={
              cart.otherType === 'Percent'
                ? 'Other discount (%)'
                : 'Other discount (₱)'
            }
            value={cart.otherDiscount}
            keyboardType="decimal-pad"
            onChangeText={(otherDiscount) => patch({ otherDiscount })}
          />
          <Select
            label="Discount Type"
            value={cart.discountType}
            onChange={(v) => patch({ discountType: v as DiscountType })}
            options={Object.entries(DISCOUNT_RATES).map(([value, rate]) => ({
              value,
              label: `${value} · ${rate}% (demo)`,
            }))}
          />
          <T variant="caption" color={C.muted}>
            Demo company configuration: Senior/PWD 10%; AYOS10 10%. Discounts
            apply sequentially: product → type → other → promo. These are sample
            rates for review.
          </T>
        </View>
      )}
      <View style={{ gap: 12 }}>
        <T variant="label">Ordered by</T>
        {cart.mode === 'Sale' && (
          <Segments
            options={['Customer', 'Staff Member']}
            value={cart.orderedBy}
            onChange={(v) => patch({ orderedBy: v as Cart['orderedBy'] })}
          />
        )}
        {cart.mode === 'Credit' || cart.orderedBy === 'Staff Member' ? (
          <>
            <Select
              label={
                cart.mode === 'Credit'
                  ? 'Credited employee *'
                  : 'Staff Member *'
              }
              value={cart.staffId}
              onChange={(staffId) => patch({ staffId })}
              searchable
              options={data.staff.map((s) => ({
                label: `${s.name} · ${s.role}`,
                value: s.id,
              }))}
            />
            {cart.staffId && (
              <Button
                label="Unlink staff"
                variant="ghost"
                icon="account-remove-outline"
                onPress={() => patch({ staffId: '' })}
              />
            )}
          </>
        ) : (
          <Field
            label="Customer name (optional)"
            placeholder="Walk-in customer"
            value={cart.customer}
            onChangeText={(customer) => patch({ customer })}
          />
        )}
      </View>
      {cart.mode === 'Sale' ? (
        <View
          style={{
            gap: 14,
            borderTopWidth: 1,
            borderColor: C.border,
            paddingTop: 16,
          }}
        >
          <T variant="h3">Payments</T>
          {cart.payments.map((payment, i) => (
            <View
              key={payment.id}
              style={{
                gap: 10,
                padding: 12,
                borderWidth: 1,
                borderColor: C.border,
                borderRadius: 8,
              }}
            >
              <Row style={{ justifyContent: 'space-between' }}>
                <T variant="label">Payment {i + 1}</T>
                {cart.payments.length > 1 && (
                  <IconButton
                    icon="close"
                    label={`Remove payment ${i + 1}`}
                    onPress={() =>
                      patch({
                        payments: cart.payments.filter(
                          (p) => p.id !== payment.id,
                        ),
                      })
                    }
                  />
                )}
              </Row>
              <Select
                label="Payment method"
                value={payment.method}
                options={['Cash', 'Card', 'GCash', 'Other'].map((value) => ({
                  label: value,
                  value,
                }))}
                onChange={(method) =>
                  patch({
                    payments: cart.payments.map((p) =>
                      p.id === payment.id
                        ? { ...p, method: method as typeof p.method }
                        : p,
                    ),
                  })
                }
              />
              <Field
                label={`Amount ${i + 1} (₱)`}
                value={payment.amount}
                placeholder="0.00"
                keyboardType="decimal-pad"
                onChangeText={(amount) =>
                  patch({
                    payments: cart.payments.map((p) =>
                      p.id === payment.id ? { ...p, amount } : p,
                    ),
                  })
                }
              />
              <Field
                label={
                  payment.method === 'Cash'
                    ? `Reference ${i + 1} (optional)`
                    : `Reference ${i + 1} *`
                }
                value={payment.reference}
                placeholder="Transaction reference"
                onChangeText={(reference) =>
                  patch({
                    payments: cart.payments.map((p) =>
                      p.id === payment.id ? { ...p, reference } : p,
                    ),
                  })
                }
              />
            </View>
          ))}
          <Row>
            <Button
              label="Add payment"
              icon="plus"
              variant="secondary"
              onPress={() =>
                patch({
                  payments: [
                    ...cart.payments,
                    {
                      id: uid('PAY'),
                      method: 'Cash',
                      amount: '',
                      reference: '',
                    },
                  ],
                })
              }
            />
            <Button
              label="Use remaining balance"
              variant="ghost"
              onPress={() => {
                const last = cart.payments.length - 1;
                const other = cart.payments
                  .slice(0, last)
                  .reduce((s, p) => s + amount(p.amount), 0);
                patch({
                  payments: cart.payments.map((p, i) =>
                    i === last
                      ? {
                          ...p,
                          amount: String(
                            round(Math.max(0, totals.total - other)),
                          ),
                        }
                      : p,
                  ),
                });
              }}
            />
          </Row>
        </View>
      ) : (
        <View
          style={{
            padding: 16,
            gap: 7,
            backgroundColor: '#F5EFFC',
            borderRadius: 8,
          }}
        >
          <T variant="label" color="#7954B2">
            Employee credit summary
          </T>
          <T variant="small">
            {data.staff.find((s) => s.id === cart.staffId)?.name ||
              'Select an employee above'}
          </T>
          <T variant="h2">Outstanding: {money(totals.total)}</T>
          <T variant="caption" color={C.muted}>
            No immediate payment collected. A demo credit voucher will be
            generated.
          </T>
        </View>
      )}
      <View>
        <TotalsRow label="Subtotal" value={money(totals.subtotal)} />
        <TotalsRow
          label="Product discounts"
          value={`−${money(totals.productDiscount)}`}
        />
        <TotalsRow
          label={`${cart.discountType} type discount`}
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
        <TotalsRow label="Service charge" value={money(totals.serviceCharge)} />
        <TotalsRow label="Grand Total" value={money(totals.total)} strong />
        {cart.mode === 'Sale' && (
          <>
            <TotalsRow label="Paid amount" value={money(totals.paid)} />
            <TotalsRow
              label="Change"
              value={money(totals.change)}
              color={C.primary}
            />
          </>
        )}
      </View>
      {!!error && (
        <T accessibilityRole="alert" variant="small" color={C.danger}>
          {error}
        </T>
      )}
      <Button
        label={cart.mode === 'Credit' ? 'Record Credit' : 'Checkout'}
        icon="check-circle-outline"
        disabled={!cart.lines.length}
        onPress={checkout}
      />
      <Row>
        <Button
          label="Hold Transaction"
          icon="pause"
          variant="secondary"
          disabled={!cart.lines.length}
          onPress={demo.holdCart}
        />
        <Button
          label="Queue Print"
          icon="printer-outline"
          variant="ghost"
          disabled={!cart.lines.length}
          onPress={queueOrder}
        />
      </Row>
    </Panel>
  );
  return (
    <View style={{ flex: 1 }}>
      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{
          padding: width < 600 ? 16 : 28,
          gap: 20,
          paddingBottom: 24,
        }}
      >
        <Heading
          title="Point of Sale"
          eyebrow="Sales & POS"
          description={`A new order starts here · ${branch?.name}`}
          action={
            <Button
              label={`Held Transactions${held.length ? ` (${held.length})` : ''}`}
              icon="pause-circle-outline"
              variant="secondary"
              onPress={() => setHeldOpen(true)}
            />
          }
        />
        <Segments
          options={
            canSplit
              ? ['Products', 'Products + Cart', 'Cart']
              : ['Products', 'Cart']
          }
          value={canSplit ? view : phoneView}
          onChange={(v) => (canSplit ? setView(v) : setPhoneView(v))}
        />
        <View
          style={{
            flexDirection: split ? 'row' : 'column',
            alignItems: 'flex-start',
            gap: 20,
          }}
        >
          {showProducts && (
            <Panel
              title="Products"
              subtitle="Tap to add to your order"
              style={{
                flex: split ? 1.05 : undefined,
                width: split ? undefined : '100%',
                minWidth: 0,
                padding: usable < 900 ? 16 : 20,
              }}
            >
              <ProductPicker
                onAdd={add}
                selected={Object.fromEntries(
                  cart.lines.map((l) => [l.productId, l.quantity]),
                )}
              />
            </Panel>
          )}
          {showCart && (
            <View
              style={{
                flex: split ? 0.95 : undefined,
                width: split ? undefined : '100%',
                minWidth: 0,
              }}
            >
              {cartPanel}
            </View>
          )}
        </View>
      </ScrollView>
      <View
        style={{
          backgroundColor: C.white,
          borderTopWidth: 1,
          borderColor: C.border,
          paddingHorizontal: width < 600 ? 16 : 28,
          paddingVertical: 12,
        }}
      >
        <Row
          style={{
            justifyContent: 'space-between',
            flexWrap: 'nowrap',
            gap: 10,
          }}
        >
          <View>
            <T variant="caption" color={C.muted}>
              {count} items · {cart.mode}
            </T>
            <T variant="h2" color={C.primary}>
              {money(totals.total)}
            </T>
          </View>
          <Button
            label={
              showCart
                ? cart.mode === 'Credit'
                  ? 'Record Credit'
                  : 'Checkout'
                : `View cart${count ? ` (${count})` : ''}`
            }
            icon={showCart ? 'check' : 'cart-outline'}
            disabled={showCart && !count}
            onPress={() => {
              if (showCart) {
                checkout();
              } else {
                setPhoneView('Cart');
                setView('Cart');
              }
            }}
          />
        </Row>
        {showCart && !!error && (
          <T
            accessibilityRole="alert"
            variant="caption"
            color={C.danger}
            style={{ marginTop: 6 }}
          >
            {error}
          </T>
        )}
      </View>
      <Sheet
        visible={heldOpen}
        title="Held Transactions"
        subtitle={branch?.name}
        onClose={() => setHeldOpen(false)}
      >
        {!held.length && (
          <Empty
            title="No held transactions"
            description="Hold an active cart to pick it up later."
            icon="pause-circle-outline"
          />
        )}
        {held.map((h) => (
          <Panel
            key={h.id}
            title={h.id}
            subtitle={`${h.cart.lines.reduce((s, l) => s + l.quantity, 0)} items · ${h.cart.mode}`}
          >
            <T variant="h2">
              {money(calculateCart(h.cart, data.products).total)}
            </T>
            <T variant="small" color={C.muted}>
              {h.cart.lines
                .map(
                  (l) =>
                    `${l.quantity} × ${data.products.find((p) => p.id === l.productId)?.name}`,
                )
                .join(', ')}
            </T>
            <Row>
              <Button
                label="Resume"
                icon="play-outline"
                onPress={() => resume(h.id)}
              />
              <Button
                label="Discard"
                variant="ghost"
                onPress={async () => {
                  if (
                    await demo.confirm(
                      'Discard held transaction?',
                      'This held cart will be removed.',
                      'Discard',
                      true,
                    )
                  )
                    demo.setData((d) => ({
                      ...d,
                      held: d.held.filter((item) => item.id !== h.id),
                    }));
                }}
              />
            </Row>
          </Panel>
        ))}
      </Sheet>
    </View>
  );
}
