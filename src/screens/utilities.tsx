import { router } from 'expo-router';
import { useState } from 'react';
import { money } from '@/demo/model';
import { useDemo } from '@/demo/store';
import {
  Badge,
  Button,
  Empty,
  Field,
  Heading,
  Page,
  Panel,
  Row,
  Segments,
  T,
  TotalsRow,
} from '@/ui/primitives';
import { C } from '@/ui/theme';

export function PrintQueueScreen() {
  const demo = useDemo();
  const [filter, setFilter] = useState('All');
  const queue = demo.data.queue.filter(
    (q) =>
      q.receipt.branchId === demo.branchId &&
      (filter === 'All' || q.status === filter),
  );
  const pending = demo.data.queue.filter(
    (q) => q.receipt.branchId === demo.branchId && q.status === 'Queued',
  ).length;
  return (
    <Page>
      <Heading
        title="Print Queue"
        eyebrow="Cashier utilities"
        description={`${demo.branch?.name} · ${pending} waiting to print`}
        action={
          <Button
            label="Simulate print all"
            icon="printer-check"
            disabled={!pending}
            onPress={() => {
              demo.setData((d) => ({
                ...d,
                queue: d.queue.map((q) =>
                  q.receipt.branchId === demo.branchId
                    ? { ...q, status: 'Printed' }
                    : q,
                ),
              }));
              demo.notify(
                'All queued jobs marked printed locally. No printer was contacted.',
              );
            }}
          />
        }
      />
      <Panel>
        <T variant="small" color={C.muted}>
          Demo printing only. Preview receipts or simulate a completed print
          job.
        </T>
        <Segments
          options={['All', 'Queued', 'Printed']}
          value={filter}
          onChange={setFilter}
        />
      </Panel>
      {queue.map((job) => (
        <Panel key={job.id}>
          <Row style={{ justifyContent: 'space-between' }}>
            <T variant="h3" style={{ flex: 1 }}>
              {job.receipt.title}
            </T>
            <Badge
              color={job.status === 'Printed' ? C.primary : '#A77B00'}
              background={job.status === 'Printed' ? C.mint : '#FFF5D9'}
            >
              {job.status}
            </Badge>
          </Row>
          <T variant="caption" color={C.muted}>
            {job.receipt.id}
          </T>
          <TotalsRow label="Receipt total" value={money(job.receipt.total)} />
          <Row>
            <Button
              label="Preview"
              icon="file-document-outline"
              variant="secondary"
              onPress={() => demo.preview(job.receipt)}
            />
            {job.status === 'Queued' && (
              <Button
                label="Print Now"
                icon="printer-outline"
                onPress={() => {
                  demo.setData((d) => ({
                    ...d,
                    queue: d.queue.map((q) =>
                      q.id === job.id ? { ...q, status: 'Printed' } : q,
                    ),
                  }));
                  demo.notify('Print simulation complete.');
                }}
              />
            )}
          </Row>
        </Panel>
      ))}
      {!queue.length && (
        <Empty
          title="Your queue is clear"
          description="Use Queue Print from POS, a booking, or a receipt preview."
          icon="printer-outline"
        />
      )}
    </Page>
  );
}
export function OrderSlipsScreen() {
  const demo = useDemo();
  const [search, setSearch] = useState('');
  const [station, setStation] = useState('All');
  const slips = demo.data.bookings
    .filter((b) => b.branchId === demo.branchId)
    .flatMap((b) =>
      b.orders.map((slip) => ({
        booking: b,
        room: demo.data.rooms.find((r) => r.id === b.roomId)!,
        slip,
      })),
    )
    .filter(
      ({ booking, room, slip }) =>
        `${booking.draft.guest} ${room.number} ${slip.id}`
          .toLowerCase()
          .includes(search.toLowerCase()) &&
        (station === 'All' || slip.items.some((i) => i.station === station)),
    );
  return (
    <Page>
      <Heading
        title="Order Slips"
        eyebrow="Cashier utilities"
        description={`Kitchen and counter orders · ${demo.branch?.name}`}
      />
      <Panel>
        <Field
          accessibilityLabel="Search order slips"
          placeholder="Search room, guest, or slip reference"
          icon="magnify"
          value={search}
          onChangeText={setSearch}
        />
        <Segments
          options={['All', 'Kitchen', 'Counter']}
          value={station}
          onChange={setStation}
        />
      </Panel>
      {slips.map(({ booking, room, slip }) => (
        <Panel
          key={slip.id}
          title={`Room ${room.number} · ${booking.draft.guest}`}
          subtitle={slip.id}
          action={
            <Badge
              color={
                slip.items.every((i) => i.cancelled) ? C.danger : C.primary
              }
            >
              {slip.items.every((i) => i.cancelled) ? 'Cancelled' : 'Open'}
            </Badge>
          }
        >
          {slip.items
            .filter((i) => station === 'All' || i.station === station)
            .map((i) => (
              <TotalsRow
                key={i.id}
                label={`${i.quantity} × ${i.name} · ${i.station}${i.cancelled ? ' · Cancelled' : ''}`}
                value={money(i.cancelled ? 0 : i.quantity * i.price)}
              />
            ))}
          <Row>
            <Button
              label="View Booking"
              variant="secondary"
              onPress={() =>
                router.push({
                  pathname: '/booking/[id]',
                  params: { id: booking.id },
                })
              }
            />
            <Button
              label="Preview Slip"
              icon="receipt-text-outline"
              variant="secondary"
              onPress={() =>
                demo.preview({
                  id: slip.id,
                  title: 'Room Order Slip',
                  branchId: booking.branchId,
                  date: slip.date,
                  total: slip.items
                    .filter((i) => !i.cancelled)
                    .reduce((s, i) => s + i.price * i.quantity, 0),
                  lines: [
                    { label: 'Room', value: room.number },
                    ...slip.items.map((i) => ({
                      label: `${i.quantity} × ${i.name}${i.cancelled ? ' (Cancelled)' : ''}`,
                      value: money(i.cancelled ? 0 : i.quantity * i.price),
                    })),
                  ],
                  note: slip.notes,
                })
              }
            />
          </Row>
        </Panel>
      ))}
      {!slips.length && (
        <Empty
          title="No order slips found"
          description="Add an order from an active room booking."
          icon="receipt-text-outline"
        />
      )}
    </Page>
  );
}
