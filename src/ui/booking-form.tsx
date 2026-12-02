import { View, useWindowDimensions } from 'react-native';
import {
  amount,
  BookingDraft,
  DiscountType,
  DISCOUNT_RATES,
  DEMO_NOW,
  isDate,
  Room,
  roomRate,
} from '@/demo/model';
import { Button, Check, Field, IconButton, Row, Select, T } from './primitives';
import { C } from './theme';

export function validateBooking(
  draft: BookingDraft,
  reserve = false,
  editing = false,
) {
  const errors: Record<string, string> = {};
  if (!draft.guest.trim()) errors.guest = 'Guest Name is required.';
  if (
    !Number.isInteger(Number(draft.guests)) ||
    Number(draft.guests) < 1 ||
    Number(draft.guests) > 10
  )
    errors.guests = 'Enter 1 to 10 guests.';
  if (!isDate(draft.date)) errors.date = 'Use a valid date: YYYY-MM-DD.';
  if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(draft.time))
    errors.time = 'Use 24-hour time: HH:mm.';
  const checkIn = new Date(
    `${draft.date}T${draft.late && !reserve ? draft.lateTime : draft.time}:00+08:00`,
  ).getTime();
  if (reserve && checkIn < new Date(DEMO_NOW).getTime())
    errors.date = 'Reservations cannot start before the demo clock.';
  if (!reserve && checkIn > new Date(DEMO_NOW).getTime())
    errors.date = 'For a future date, use Reserve Room.';
  if (
    !reserve &&
    !editing &&
    !draft.late &&
    checkIn < new Date(DEMO_NOW).getTime()
  )
    errors.date = 'Enable Late booking for a backdated check-in.';
  if (draft.late && !/^([01]\d|2[0-3]):[0-5]\d$/.test(draft.lateTime))
    errors.lateTime = 'Use 24-hour time: HH:mm.';
  if (
    Number(draft.otherDiscount) < 0 ||
    Number(draft.otherDiscount) > 100 ||
    !Number.isFinite(Number(draft.otherDiscount))
  )
    errors.otherDiscount = 'Enter a discount from 0 to 100.';
  if (draft.promo && draft.promo.toUpperCase() !== 'AYOS10')
    errors.promo = 'Demo promo code: AYOS10.';
  if (draft.guestType !== 'Regular' && !draft.seniors.length)
    errors.seniors = 'Add the Senior/PWD guest name and ID.';
  if (draft.seniors.some((s) => !s.name.trim() || !s.id.trim()))
    errors.seniors = 'Complete the name and ID for every Senior/PWD row.';
  if (draft.seniors.length > amount(draft.guests))
    errors.seniors = 'Senior/PWD rows cannot exceed guest count.';
  return errors;
}
export function BookingFormFields({
  draft,
  onChange,
  room,
  errors = {},
}: {
  draft: BookingDraft;
  onChange: (draft: BookingDraft) => void;
  room: Room;
  errors?: Record<string, string>;
}) {
  const { width } = useWindowDimensions();
  const patch = (update: Partial<BookingDraft>) =>
    onChange({ ...draft, ...update });
  const columns = width >= 600;
  return (
    <View style={{ gap: 18 }}>
      <Field
        label="Guest Name *"
        value={draft.guest}
        onChangeText={(guest) => patch({ guest })}
        placeholder="Guest name"
        error={errors.guest}
      />
      <View style={{ flexDirection: columns ? 'row' : 'column', gap: 14 }}>
        <View style={{ flex: 1 }}>
          <Field
            label="Guest Count *"
            value={draft.guests}
            onChangeText={(guests) => patch({ guests })}
            keyboardType="number-pad"
            error={errors.guests}
          />
        </View>
        <View style={{ flex: 1 }}>
          <Select
            label="Guest Type"
            value={draft.guestType}
            onChange={(guestType) =>
              patch({ guestType: guestType as DiscountType })
            }
            options={Object.entries(DISCOUNT_RATES).map(([value, rate]) => ({
              value,
              label: `${value} · ${rate}% demo`,
            }))}
          />
        </View>
      </View>
      <View style={{ flexDirection: columns ? 'row' : 'column', gap: 14 }}>
        <View style={{ flex: 1 }}>
          <Field
            label="Promo Code (optional)"
            placeholder="AYOS10"
            value={draft.promo}
            onChangeText={(promo) => patch({ promo: promo.toUpperCase() })}
            autoCapitalize="characters"
            error={errors.promo}
          />
        </View>
        <View style={{ flex: 1 }}>
          <Field
            label="Other Discount (%)"
            value={draft.otherDiscount}
            onChangeText={(otherDiscount) => patch({ otherDiscount })}
            keyboardType="decimal-pad"
            error={errors.otherDiscount}
          />
        </View>
      </View>
      <View style={{ flexDirection: columns ? 'row' : 'column', gap: 14 }}>
        <View style={{ flex: 1 }}>
          <Field
            label="Booking date"
            value={draft.date}
            onChangeText={(date) => patch({ date })}
            placeholder="YYYY-MM-DD"
            error={errors.date}
          />
        </View>
        <View style={{ flex: 1 }}>
          <Field
            label="Booking time"
            value={draft.time}
            onChangeText={(time) => patch({ time })}
            placeholder="HH:mm"
            error={errors.time}
          />
        </View>
      </View>
      <Check
        label="Late booking"
        hint="Use actual date and check-in time for a backdated arrival."
        checked={draft.late}
        onChange={(late) => patch({ late })}
      />
      {draft.late && (
        <Field
          label="Actual check-in time"
          value={draft.lateTime}
          onChangeText={(lateTime) => patch({ lateTime })}
          placeholder="HH:mm"
          error={errors.lateTime}
        />
      )}
      <Select
        label="Hours Availed / Room Rate"
        value={String(draft.hours)}
        options={[3, 12, 24].map((hours) => ({
          label: `${hours} hours · ₱${roomRate(hours, room.type).toLocaleString('en-PH', { minimumFractionDigits: 2 })}`,
          value: String(hours),
        }))}
        onChange={(hours) => patch({ hours: Number(hours) })}
      />
      <View
        style={{
          padding: 15,
          backgroundColor: C.mint,
          borderRadius: 8,
          gap: 5,
        }}
      >
        <T variant="label" color={C.primary}>
          Two guests included
        </T>
        <T variant="small">
          Additional guests: ₱150.00 each · {room.type} room
        </T>
        <T variant="caption" color={C.muted}>
          Sample company configuration: Senior/PWD 10%, AYOS10 10%. These are
          demo rates, applied sequentially.
        </T>
      </View>
      <Row style={{ justifyContent: 'space-between' }}>
        <T variant="h3">Senior/PWD Count ({draft.seniors.length})</T>
        <Button
          label="Add row"
          icon="plus"
          variant="secondary"
          onPress={() =>
            patch({ seniors: [...draft.seniors, { name: '', id: '' }] })
          }
        />
      </Row>
      {draft.seniors.map((senior, i) => (
        <View
          key={i}
          style={{
            padding: 14,
            borderWidth: 1,
            borderColor: C.border,
            borderRadius: 8,
            gap: 12,
          }}
        >
          <Row style={{ justifyContent: 'space-between' }}>
            <T variant="label">Guest {i + 1}</T>
            <IconButton
              icon="close"
              label={`Remove Senior/PWD row ${i + 1}`}
              onPress={() =>
                patch({ seniors: draft.seniors.filter((_, n) => n !== i) })
              }
            />
          </Row>
          <Field
            label="Senior/PWD Name"
            value={senior.name}
            onChangeText={(name) =>
              patch({
                seniors: draft.seniors.map((s, n) =>
                  i === n ? { ...s, name } : s,
                ),
              })
            }
          />
          <Field
            label="Senior/PWD ID"
            value={senior.id}
            onChangeText={(id) =>
              patch({
                seniors: draft.seniors.map((s, n) =>
                  i === n ? { ...s, id } : s,
                ),
              })
            }
          />
        </View>
      ))}
      {errors.seniors && (
        <T variant="small" color={C.danger}>
          {errors.seniors}
        </T>
      )}
      <Field
        label="Notes"
        multiline
        value={draft.notes}
        onChangeText={(notes) => patch({ notes })}
        placeholder="Special requests, arrival notes..."
      />
    </View>
  );
}
