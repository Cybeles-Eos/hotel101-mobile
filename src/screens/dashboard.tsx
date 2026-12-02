import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, View, useWindowDimensions } from 'react-native';
import { DEMO_DATE, MONTHS, money } from '@/demo/model';
import { useDemo } from '@/demo/store';
import {
  Badge,
  Button,
  Heading,
  Icon,
  Page,
  Panel,
  Row,
  Select,
  T,
} from '@/ui/primitives';
import { C, contentWidth, Fonts } from '@/ui/theme';

export function DashboardScreen() {
  const { data, branchId, branch } = useDemo();
  const { width } = useWindowDimensions();
  const [measuredWidth, setMeasuredWidth] = useState(0);
  const available = Math.min(
    contentWidth(width) - (width < 600 ? 32 : 56),
    measuredWidth || Infinity,
  );
  const [month, setMonth] = useState('12');
  const [year, setYear] = useState('2026');
  const [selectedDay, setSelectedDay] = useState<number | null>(null);
  const period = `${year}-${month.padStart(2, '0')}`;
  const transactions = data.transactions.filter(
    (t) => t.branchId === branchId && t.date.startsWith(period),
  );
  const sum = (kind?: string) =>
    transactions
      .filter((t) => !kind || t.kind === kind)
      .reduce((s, t) => s + t.total, 0);
  const expenses = data.expenses.filter(
    (e) =>
      e.branchId === branchId &&
      e.status === 'Active' &&
      e.date.startsWith(period),
  );
  const summaries = [
    {
      label: 'Total Sales',
      amount: sum(),
      caption: `${transactions.length} total transactions`,
      icon: 'chart-box-outline',
      color: C.primary,
      background: C.mint,
    },
    {
      label: 'Total OTC Sales',
      amount: sum('Sale'),
      caption: `${transactions.filter((t) => t.kind === 'Sale').length} over-the-counter sales`,
      icon: 'cart-outline',
      color: C.blue,
      background: '#EAF2FF',
    },
    {
      label: 'Employee Credits',
      amount: sum('Credit'),
      caption: `${transactions.filter((t) => t.kind === 'Credit').length} employee credit orders`,
      icon: 'account-cash-outline',
      color: '#8E60CB',
      background: '#F2EBFB',
    },
    {
      label: 'Total Expenses',
      amount: expenses.reduce((s, e) => s + e.amount, 0),
      caption: `${expenses.length} expense vouchers`,
      icon: 'cash-minus',
      color: '#E14B70',
      background: '#FDEBF0',
    },
    {
      label: 'Booking Sales & Orders',
      amount: sum('Booking'),
      caption: `${transactions.filter((t) => t.kind === 'Booking').length} settled bookings`,
      icon: 'bed-double-outline',
      color: '#CA960E',
      background: '#FFF6DA',
    },
  ];
  const sold = new Map<string, number>();
  transactions.forEach((t) =>
    t.lines.forEach((l) =>
      sold.set(l.productId, (sold.get(l.productId) || 0) + l.quantity),
    ),
  );
  const top = [...sold.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5)
    .map(([id, units]) => ({
      product: data.products.find((p) => p.id === id)!,
      units,
    }));
  const days = [
    ...new Set(transactions.map((t) => Number(t.date.slice(8, 10)))),
  ].sort((a, b) => a - b);
  const chart = days.map((day) => ({
    day,
    total: transactions
      .filter((t) => Number(t.date.slice(8, 10)) === day)
      .reduce((s, t) => s + t.total, 0),
  }));
  const max = Math.max(...chart.map((d) => d.total), 1);
  const columns = available >= 960 ? 5 : available >= 440 ? 2 : 1;
  const selected = chart.find((d) => d.day === selectedDay);
  const rooms = data.rooms.filter((r) => r.branchId === branchId);
  return (
    <Page>
      <Heading
        title="Cashier Dashboard"
        eyebrow="A clear view of your business"
        description={`See how ${branch?.name} is doing - ${MONTHS[Number(month) - 1]} ${year}`}
        action={width >= 600 ? <Badge>Cashier overview</Badge> : undefined}
      />
      <View
        onLayout={(event) => setMeasuredWidth(event.nativeEvent.layout.width)}
        style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 14 }}
      >
        {summaries.map((summary) => (
          <Panel
            key={summary.label}
            style={{
              width: Math.floor((available - 2 - (columns - 1) * 14) / columns),
              minHeight: 156,
              padding: columns === 5 ? 15 : 20,
              gap: 14,
            }}
          >
            <Row
              style={{
                justifyContent: 'space-between',
                alignItems: 'flex-start',
                gap: 8,
              }}
            >
              <T
                variant="small"
                color={C.muted}
                style={{ flex: 1, minHeight: 40 }}
              >
                {summary.label}
              </T>
              <View
                style={{
                  width: 37,
                  height: 37,
                  borderRadius: 11,
                  backgroundColor: summary.background,
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <Icon name={summary.icon} size={21} color={summary.color} />
              </View>
            </Row>
            <T variant="amount" style={{ fontSize: columns === 5 ? 21 : 28 }}>
              {money(summary.amount)}
            </T>
            <T variant="caption" color={C.muted}>
              {summary.caption}
            </T>
          </Panel>
        ))}
      </View>
      <View
        style={{ flexDirection: available >= 900 ? 'row' : 'column', gap: 20 }}
      >
        <Panel
          title="Sales Details"
          subtitle="A daily snapshot of sales, credits, and settled bookings"
          style={{ flex: available >= 900 ? 1.45 : undefined, minWidth: 0 }}
        >
          <Row>
            <View style={{ flex: 1, minWidth: 125 }}>
              <Select
                label="Month"
                value={month}
                onChange={(v) => {
                  setMonth(v);
                  setSelectedDay(null);
                }}
                options={MONTHS.map((label, i) => ({
                  label,
                  value: String(i + 1),
                }))}
              />
            </View>
            <View style={{ width: 105 }}>
              <Select
                label="Year"
                value={year}
                onChange={(v) => {
                  setYear(v);
                  setSelectedDay(null);
                }}
                options={['2024', '2025', '2026'].map((value) => ({
                  label: value,
                  value,
                }))}
              />
            </View>
          </Row>
          <View style={{ gap: 6 }}>
            <T variant="amount" color={C.primary}>
              {money(selected?.total ?? sum())}
            </T>
            <Row style={{ gap: 6 }}>
              <View
                style={{
                  width: 7,
                  height: 7,
                  borderRadius: 4,
                  backgroundColor: C.teal,
                }}
              />
              <T variant="caption" color={C.muted}>
                {selected
                  ? `${MONTHS[Number(month) - 1]} ${selected.day} · Tap again to show month`
                  : 'Total sales for selected month'}
              </T>
            </Row>
          </View>
          <View
            accessibilityRole="image"
            accessibilityLabel={`Sales chart. ${chart.map((d) => `Day ${d.day}: ${money(d.total)}`).join(', ')}`}
            style={{ height: 215, flexDirection: 'row', gap: 10 }}
          >
            <View
              style={{
                justifyContent: 'space-between',
                paddingBottom: 25,
                width: 41,
              }}
            >
              <T variant="caption" color={C.muted}>
                {Math.ceil(max / 1000)}k
              </T>
              <T variant="caption" color={C.muted}>
                {Math.ceil(max / 2000)}k
              </T>
              <T variant="caption" color={C.muted}>
                0
              </T>
            </View>
            <View style={{ flex: 1, justifyContent: 'flex-end' }}>
              <View
                pointerEvents="none"
                style={{
                  position: 'absolute',
                  top: 0,
                  bottom: 26,
                  left: 0,
                  right: 0,
                  justifyContent: 'space-between',
                }}
              >
                {[0, 1, 2, 3].map((i) => (
                  <View
                    key={i}
                    style={{
                      borderTopWidth: 1,
                      borderColor: '#EDF0F2',
                      borderStyle: 'dashed',
                    }}
                  />
                ))}
              </View>
              <View
                style={{
                  flexDirection: 'row',
                  alignItems: 'flex-end',
                  gap: 10,
                  height: '100%',
                }}
              >
                {chart.map((d) => (
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={`Sales on day ${d.day}: ${money(d.total)}`}
                    key={d.day}
                    onPress={() =>
                      setSelectedDay(selectedDay === d.day ? null : d.day)
                    }
                    style={{
                      flex: 1,
                      height: '100%',
                      alignItems: 'center',
                      justifyContent: 'flex-end',
                      gap: 8,
                    }}
                  >
                    <View
                      style={{
                        width: '65%',
                        minWidth: 12,
                        maxWidth: 42,
                        height: Math.max(4, (d.total / max) * 177),
                        borderTopLeftRadius: 6,
                        borderTopRightRadius: 6,
                        backgroundColor:
                          selectedDay === d.day ? C.primary : C.teal,
                        opacity:
                          selectedDay && selectedDay !== d.day ? 0.35 : 1,
                      }}
                    />
                    <T variant="caption" color={C.muted}>
                      {String(d.day).padStart(2, '0')}
                    </T>
                  </Pressable>
                ))}
              </View>
            </View>
          </View>
        </Panel>
        <Panel
          title="Top Products"
          subtitle={branch?.name}
          style={{ flex: available >= 900 ? 1 : undefined, minWidth: 0 }}
        >
          <Row
            style={{
              borderBottomWidth: 1,
              borderColor: C.border,
              paddingBottom: 12,
            }}
          >
            <T variant="caption" color={C.muted} style={{ width: 30 }}>
              Rank
            </T>
            <T variant="caption" color={C.muted} style={{ flex: 1 }}>
              Product
            </T>
            <T variant="caption" color={C.muted}>
              Units Sold
            </T>
          </Row>
          {top.map(({ product, units }, i) => (
            <Row
              key={product.id}
              style={{ flexWrap: 'nowrap', paddingVertical: 5 }}
            >
              <T
                variant="label"
                color={i === 0 ? C.primary : C.muted}
                style={{ width: 30 }}
              >
                0{i + 1}
              </T>
              <View
                style={{
                  width: 38,
                  height: 42,
                  borderRadius: 8,
                  backgroundColor: product.color,
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <Icon name={product.icon} size={22} color={C.primary} />
              </View>
              <View style={{ flex: 1 }}>
                <T variant="label">{product.name}</T>
                <T variant="caption" color={C.muted}>
                  {product.category}
                </T>
              </View>
              <T variant="label" style={{ width: 35, textAlign: 'right' }}>
                {units}
              </T>
            </Row>
          ))}
          <Button
            label="Go to POS"
            variant="ghost"
            icon="arrow-right"
            onPress={() => router.push('/pos')}
          />
        </Panel>
      </View>
      <Panel
        title="Keep your day moving"
        subtitle={`${rooms.length} rooms at ${branch?.name}`}
      >
        <Row>
          {[
            { icon: 'cart-outline', label: 'Open POS', route: '/pos' },
            {
              icon: 'bed-double-outline',
              label: 'Booking Board',
              route: '/booking-board',
            },
            { icon: 'cash-minus', label: 'Record Expense', route: '/expenses' },
          ].map((a) => (
            <Button
              key={a.label}
              label={a.label}
              icon={a.icon}
              variant="secondary"
              onPress={() => router.push(a.route as '/pos')}
            />
          ))}
        </Row>
        <Row style={{ justifyContent: 'space-between' }}>
          <T variant="small" color={C.muted}>
            {rooms.filter((r) => r.status === 'Available').length} available ·{' '}
            {
              rooms.filter((r) =>
                ['Occupied', 'Grace period', 'Freeze Hours'].includes(r.status),
              ).length
            }{' '}
            in-house · {rooms.filter((r) => r.status === 'Reserved').length}{' '}
            reserved
          </T>
          <T
            variant="caption"
            color={C.muted}
            style={{ fontFamily: Fonts.medium }}
          >
            Demo clock: {DEMO_DATE} · 2:00 PM
          </T>
        </Row>
      </Panel>
    </Page>
  );
}
