import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, View, useWindowDimensions } from 'react-native';
import {
  bookingTotals,
  displayDate,
  money,
  newBookingDraft,
  Room,
  ROOM_STATUS,
  RoomStatus,
} from '@/demo/model';
import { createBooking } from '@/demo/mutations';
import { useDemo } from '@/demo/store';
import { BookingFormFields, validateBooking } from '@/ui/booking-form';
import {
  Badge,
  Button,
  Empty,
  Field,
  Heading,
  Icon,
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

const fills: Record<RoomStatus, string> = {
  Available: 'rgba(45,163,92,.75)',
  Occupied: 'rgba(214,83,83,.88)',
  Reserved: 'rgba(174,5,186,.85)',
  'Grace period': 'rgba(220,163,19,.82)',
  'Freeze Hours': 'rgba(255,118,33,.86)',
  Maintenance: 'rgba(115,69,54,.88)',
  Housekeeping: 'rgba(79,134,247,.86)',
};
export function BookingBoardScreen() {
  const demo = useDemo();
  const { data, branchId, branch } = demo;
  const { width } = useWindowDimensions();
  const [measuredWidth, setMeasuredWidth] = useState(0);
  const usable = Math.min(
    contentWidth(width) - (width < 600 ? 32 : 56),
    measuredWidth || Infinity,
  );
  const [view, setView] = useState('Room Board');
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('All');
  const [selectedRoom, setSelectedRoom] = useState<Room | null>(null);
  const [draft, setDraft] = useState(newBookingDraft);
  const [dirty, setDirty] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [infoRoom, setInfoRoom] = useState<Room | null>(null);
  const [from, setFrom] = useState('2026-12-01');
  const [to, setTo] = useState('2026-12-31');
  const [historyStatus, setHistoryStatus] = useState('All');
  const rooms = data.rooms.filter((r) => r.branchId === branchId);
  const filtered = rooms.filter(
    (r) =>
      (status === 'All' || r.status === status) &&
      `${r.number} ${r.type} ${data.bookings.find((b) => b.roomId === r.id && ['Active', 'Reserved'].includes(b.status))?.draft.guest || ''}`
        .toLowerCase()
        .includes(search.toLowerCase()),
  );
  const columns = usable >= 950 ? 5 : usable >= 700 ? 4 : usable >= 440 ? 3 : 2;
  const history = data.bookings.filter(
    (b) =>
      b.branchId === branchId &&
      (historyStatus === 'All' || b.status === historyStatus) &&
      b.draft.date >= from &&
      b.draft.date <= to,
  );
  async function closeForm() {
    if (
      !dirty ||
      (await demo.confirm(
        'Discard booking form?',
        'Your unsaved guest and booking details will be discarded.',
        'Discard',
        true,
      ))
    ) {
      setSelectedRoom(null);
      setDirty(false);
    }
  }
  function openRoom(room: Room) {
    if (room.status === 'Available') {
      setSelectedRoom(room);
      setDraft(newBookingDraft());
      setErrors({});
      setDirty(false);
      return;
    }
    const booking = data.bookings.find(
      (b) => b.roomId === room.id && ['Active', 'Reserved'].includes(b.status),
    );
    if (booking)
      router.push({ pathname: '/booking/[id]', params: { id: booking.id } });
    else setInfoRoom(room);
  }
  function save(reserve: boolean, queue = false) {
    const nextErrors = validateBooking(draft, reserve);
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length || !selectedRoom) return;
    const result = createBooking(data, selectedRoom.id, draft, reserve);
    demo.setData(result.data);
    setSelectedRoom(null);
    setDirty(false);
    demo.record(result.receipt);
    if (queue) demo.queueReceipt(result.receipt);
    demo.notify(
      reserve
        ? 'Reservation created successfully.'
        : 'Check-in started. Room status updated.',
    );
  }
  const preview = selectedRoom
    ? bookingTotals({ draft, orders: [], paid: 0 }, selectedRoom)
    : null;
  return (
    <Page>
      <Heading
        title="Booking Board"
        eyebrow="Hotel / Rooms"
        description={`${branch?.name} · All ${rooms.length} rooms, in one place`}
        action={
          <Badge>
            {rooms.filter((r) => r.status === 'Available').length} available now
          </Badge>
        }
      />
      <Segments
        options={['Room Board', 'Booking History']}
        value={view}
        onChange={setView}
      />
      {view === 'Room Board' ? (
        <>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={{ gap: 10 }}
          >
            <Pressable
              accessibilityRole="button"
              onPress={() => setStatus('All')}
              style={{
                backgroundColor: status === 'All' ? C.nav : C.white,
                borderWidth: 1,
                borderColor: C.border,
                borderRadius: 10,
                padding: 13,
                minWidth: 90,
                gap: 7,
              }}
            >
              <T variant="caption" color={status === 'All' ? C.white : C.muted}>
                All rooms
              </T>
              <T variant="h2" color={status === 'All' ? C.white : C.ink}>
                {rooms.length}
              </T>
            </Pressable>
            {Object.entries(ROOM_STATUS).map(([label, style]) => (
              <Pressable
                key={label}
                accessibilityRole="button"
                accessibilityLabel={`Filter ${label}`}
                onPress={() => setStatus(status === label ? 'All' : label)}
                style={{
                  minWidth: 112,
                  backgroundColor: status === label ? style.soft : C.white,
                  borderWidth: 1,
                  borderColor: status === label ? style.color : C.border,
                  borderRadius: 10,
                  padding: 13,
                  gap: 7,
                }}
              >
                <Row style={{ gap: 6 }}>
                  <View
                    style={{
                      width: 6,
                      height: 6,
                      borderRadius: 3,
                      backgroundColor: style.color,
                    }}
                  />
                  <T variant="caption">{label}</T>
                </Row>
                <T variant="h2" color={style.color}>
                  {rooms.filter((r) => r.status === label).length}
                </T>
              </Pressable>
            ))}
          </ScrollView>
          <Field
            accessibilityLabel="Search rooms"
            placeholder="Search room number or guest name"
            icon="magnify"
            value={search}
            onChangeText={setSearch}
          />
          <Row style={{ justifyContent: 'space-between' }}>
            <T variant="label">
              {status === 'All' ? 'All rooms' : status}{' '}
              <T color={C.muted}>({filtered.length})</T>
            </T>
            <T variant="caption" color={C.muted}>
              Demo clock · Dec 18, 2:00 PM
            </T>
          </Row>
          <View
            onLayout={(event) =>
              setMeasuredWidth(event.nativeEvent.layout.width)
            }
            style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12 }}
          >
            {filtered.map((room) => {
              const booking = data.bookings.find(
                (b) =>
                  b.roomId === room.id &&
                  ['Active', 'Reserved'].includes(b.status),
              );
              return (
                <Pressable
                  key={room.id}
                  accessibilityRole="button"
                  accessibilityLabel={`Room ${room.number}, ${room.status}`}
                  onPress={() => openRoom(room)}
                  style={({ pressed }) => [
                    {
                      width: Math.floor((usable - 2 - 12 * (columns - 1)) / columns),
                      minHeight: 166,
                      borderRadius: 12,
                      backgroundColor: fills[room.status],
                      padding: 15,
                      gap: 10,
                      overflow: 'hidden',
                      opacity: pressed ? 0.8 : 1,
                    },
                  ]}
                >
                  <Row
                    style={{
                      justifyContent: 'space-between',
                      flexWrap: 'nowrap',
                    }}
                  >
                    <View>
                      <T variant="caption" color="#FFFFFFD9">
                        ROOM NO.
                      </T>
                      <T
                        variant="h1"
                        color={C.white}
                        style={{ fontSize: 32, lineHeight: 38 }}
                      >
                        {room.number}
                      </T>
                    </View>
                    <Icon
                      name={ROOM_STATUS[room.status].icon}
                      size={29}
                      color="#FFFFFFBA"
                    />
                  </Row>
                  <View
                    style={{
                      backgroundColor: '#FFFFFFE8',
                      alignSelf: 'flex-start',
                      paddingHorizontal: 7,
                      paddingVertical: 3,
                      borderRadius: 5,
                    }}
                  >
                    <T variant="caption" color={C.ink}>
                      {room.status}
                    </T>
                  </View>
                  <T variant="small" color={C.white} numberOfLines={1}>
                    {booking ? booking.draft.guest : room.type}
                  </T>
                  <T variant="caption" color="#FFFFFFDE">
                    {room.status === 'Available'
                      ? 'Check-in or reserve →'
                      : room.status === 'Reserved'
                        ? 'View reservation →'
                        : booking
                          ? `${booking.draft.hours} hours · View details →`
                          : 'View room information →'}
                  </T>
                </Pressable>
              );
            })}
          </View>
          {!filtered.length && (
            <Empty
              title="No rooms match"
              description="Try a different room number or status filter."
              icon="bed-empty"
            />
          )}
        </>
      ) : (
        <>
          <Panel
            title="Booking History"
            subtitle="Completed, cancelled, and current bookings for this branch"
          >
            <Row style={{ alignItems: 'flex-start' }}>
              <View style={{ flex: 1, minWidth: 125 }}>
                <Field
                  label="From date"
                  value={from}
                  onChangeText={setFrom}
                  placeholder="YYYY-MM-DD"
                />
              </View>
              <View style={{ flex: 1, minWidth: 125 }}>
                <Field
                  label="To date"
                  value={to}
                  onChangeText={setTo}
                  placeholder="YYYY-MM-DD"
                />
              </View>
              <View style={{ flex: 1, minWidth: 155 }}>
                <Select
                  label="Booking status"
                  value={historyStatus}
                  onChange={setHistoryStatus}
                  options={[
                    'All',
                    'Active',
                    'Reserved',
                    'Completed',
                    'Cancelled',
                  ].map((value) => ({ value, label: value }))}
                />
              </View>
            </Row>
          </Panel>
          {history.map((booking) => (
            <Panel key={booking.id}>
              <Row style={{ justifyContent: 'space-between' }}>
                <View style={{ flex: 1, gap: 4 }}>
                  <T variant="h3">{booking.draft.guest}</T>
                  <T variant="caption" color={C.muted}>
                    {booking.id} · Room{' '}
                    {data.rooms.find((r) => r.id === booking.roomId)?.number}
                  </T>
                </View>
                <Badge
                  color={booking.status === 'Cancelled' ? C.danger : C.primary}
                  background={
                    booking.status === 'Cancelled' ? '#FDECEB' : C.mint
                  }
                >
                  {booking.status}
                </Badge>
              </Row>
              <T variant="small" color={C.muted}>
                {displayDate(booking.checkIn)}
              </T>
              <Row style={{ justifyContent: 'space-between' }}>
                <T variant="h3">
                  {money(
                    bookingTotals(
                      booking,
                      data.rooms.find((r) => r.id === booking.roomId),
                    ).total,
                  )}
                </T>
                <Button
                  label="View details"
                  variant="secondary"
                  onPress={() =>
                    router.push({
                      pathname: '/booking/[id]',
                      params: { id: booking.id },
                    })
                  }
                />
              </Row>
            </Panel>
          ))}
          {!history.length && (
            <Empty
              title="No bookings in this period"
              description="Adjust the dates or booking status."
            />
          )}
        </>
      )}
      <Sheet
        visible={!!selectedRoom}
        title={`Room NO. ${selectedRoom?.number || ''}`}
        subtitle="Check-in / Reserve Room"
        onClose={closeForm}
        footer={
          <>
            <Button label="Cancel" variant="secondary" onPress={closeForm} />
            <Button
              label="Reserve Room"
              icon="calendar-clock"
              variant="secondary"
              onPress={() => save(true)}
            />
            <Button
              label="Start Check-in"
              icon="login"
              onPress={() => save(false)}
            />
            <Button
              label="Queue Print"
              variant="ghost"
              icon="printer-outline"
              onPress={() => save(false, true)}
            />
          </>
        }
      >
        {selectedRoom && (
          <BookingFormFields
            room={selectedRoom}
            draft={draft}
            errors={errors}
            onChange={(next) => {
              setDraft(next);
              setDirty(true);
            }}
          />
        )}
        {preview && (
          <Panel title="Charges preview">
            <TotalsRow label="Room charges" value={money(preview.roomCharge)} />
            <TotalsRow
              label="Extra guest charges"
              value={money(preview.extraGuest)}
            />
            <TotalsRow
              label="Guest type discount"
              value={`−${money(preview.typeDiscount)}`}
            />
            <TotalsRow
              label="Other discount"
              value={`−${money(preview.otherDiscount)}`}
            />
            <TotalsRow
              label="Promo discount"
              value={`−${money(preview.promoDiscount)}`}
            />
            <TotalsRow label="Total" value={money(preview.total)} strong />
          </Panel>
        )}
        {!!Object.keys(errors).length && (
          <T accessibilityRole="alert" color={C.danger}>
            Please correct the highlighted booking fields.
          </T>
        )}
      </Sheet>
      <Sheet
        visible={!!infoRoom}
        title={`Room ${infoRoom?.number || ''}`}
        onClose={() => setInfoRoom(null)}
        narrow
      >
        <Badge>{infoRoom?.status}</Badge>
        <T>{infoRoom?.notes}</T>
        <T variant="small" color={C.muted}>
          This room is unavailable for check-in. Its status is managed by the
          assigned operations team.
        </T>
        <Button
          label="Back to Booking Board"
          variant="secondary"
          onPress={() => setInfoRoom(null)}
        />
      </Sheet>
    </Page>
  );
}
