import { useState } from 'react';
import { View, useWindowDimensions } from 'react-native';
import {
  amount,
  CASHIER,
  DEMO_DATE,
  Expense,
  isDate,
  money,
  uid,
} from '@/demo/model';
import { expenseReceipt, useDemo } from '@/demo/store';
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
  Select,
  Sheet,
  T,
  TotalsRow,
} from '@/ui/primitives';
import { C, contentWidth } from '@/ui/theme';

const categories = [
  'Supplies',
  'Kitchen',
  'Repairs',
  'Utilities',
  'Transportation',
  'Other',
];
type Draft = {
  description: string;
  amount: string;
  category: string;
  staffId: string;
  date: string;
};
const blank = (): Draft => ({
  description: '',
  amount: '',
  category: 'Supplies',
  staffId: CASHIER.id,
  date: DEMO_DATE,
});
export function ExpensesScreen() {
  const demo = useDemo();
  const { data, branch, branchId } = demo;
  const { width } = useWindowDimensions();
  const wide = contentWidth(width) >= 840;
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('All');
  const [status, setStatus] = useState('All');
  const [from, setFrom] = useState('2026-12-01');
  const [to, setTo] = useState('2026-12-31');
  const [formOpen, setFormOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draft, setDraft] = useState<Draft>(blank);
  const [dirty, setDirty] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [detailId, setDetailId] = useState<string | null>(null);
  const [voidId, setVoidId] = useState<string | null>(null);
  const [reason, setReason] = useState('');
  const [voidError, setVoidError] = useState('');
  const expenses = data.expenses
    .filter(
      (e) =>
        e.branchId === branchId &&
        (status === 'All' || e.status === status) &&
        (category === 'All' || e.category === category) &&
        (!from || e.date >= from) &&
        (!to || e.date <= to) &&
        `${e.description} ${e.voucher} ${data.staff.find((s) => s.id === e.staffId)?.name}`
          .toLowerCase()
          .includes(search.toLowerCase()),
    )
    .sort((a, b) => b.date.localeCompare(a.date));
  const selected = data.expenses.find((e) => e.id === detailId);
  const patch = (update: Partial<Draft>) => {
    setDraft((d) => ({ ...d, ...update }));
    setDirty(true);
  };
  function openForm(expense?: Expense) {
    setEditingId(expense?.id || null);
    setDraft(
      expense
        ? {
            description: expense.description,
            amount: String(expense.amount),
            category: expense.category,
            staffId: expense.staffId,
            date: expense.date,
          }
        : blank(),
    );
    setErrors({});
    setDirty(false);
    setDetailId(null);
    setFormOpen(true);
  }
  async function closeForm() {
    if (
      !dirty ||
      (await demo.confirm(
        'Discard expense changes?',
        'The unsaved expense details will be discarded.',
        'Discard',
        true,
      ))
    )
      setFormOpen(false);
  }
  function save() {
    const next: Record<string, string> = {};
    if (!draft.description.trim())
      next.description = 'Description is required.';
    if (amount(draft.amount) <= 0 || !Number.isFinite(Number(draft.amount)))
      next.amount = 'Enter a positive amount.';
    if (!draft.staffId) next.staff = 'Select the responsible employee.';
    if (!isDate(draft.date)) next.date = 'Enter a valid YYYY-MM-DD date.';
    setErrors(next);
    if (Object.keys(next).length || !branchId) return;
    const old = data.expenses.find((e) => e.id === editingId);
    const expense: Expense = {
      id: old?.id || uid('EXP'),
      branchId,
      date: draft.date,
      description: draft.description.trim(),
      amount: Math.round(amount(draft.amount) * 100) / 100,
      category: draft.category,
      staffId: draft.staffId,
      voucher: old?.voucher || uid(`DV-${branch?.short}`),
      status: 'Active',
    };
    const updated = {
      ...data,
      expenses: old
        ? data.expenses.map((e) => (e.id === expense.id ? expense : e))
        : [expense, ...data.expenses],
    };
    demo.setData(updated);
    setFormOpen(false);
    setDirty(false);
    demo.record(expenseReceipt(updated, expense.id));
    demo.notify(
      old
        ? 'Expense updated. Voucher is ready.'
        : 'Expense saved. Voucher number generated.',
    );
  }
  function voidExpense() {
    if (!reason.trim()) {
      setVoidError('Enter the reason for voiding this expense.');
      return;
    }
    demo.setData((d) => ({
      ...d,
      expenses: d.expenses.map((e) =>
        e.id === voidId ? { ...e, status: 'Voided', reason } : e,
      ),
    }));
    setVoidId(null);
    setDetailId(null);
    demo.notify('Expense voided. Dashboard expense total updated.');
  }
  return (
    <Page>
      <Heading
        title="Expenses"
        eyebrow="Finance"
        description={`Daily expenses and vouchers · ${branch?.name}`}
        action={
          <Button label="Add Expense" icon="plus" onPress={() => openForm()} />
        }
      />
      <View style={{ flexDirection: width < 600 ? 'column' : 'row', gap: 16 }}>
        <Panel style={{ flex: 1 }}>
          <Row>
            <View
              style={{
                backgroundColor: '#FDEBF0',
                padding: 12,
                borderRadius: 10,
              }}
            >
              <Icon name="cash-minus" color="#E14B70" size={25} />
            </View>
            <View style={{ flex: 1, gap: 3 }}>
              <T variant="small" color={C.muted}>
                Total Expenses · filtered
              </T>
              <T variant="amount">
                {money(
                  expenses
                    .filter((e) => e.status === 'Active')
                    .reduce((s, e) => s + e.amount, 0),
                )}
              </T>
            </View>
          </Row>
        </Panel>
        <Panel style={{ flex: 1 }}>
          <T color={C.muted}>Expense vouchers</T>
          <T variant="amount">{expenses.length}</T>
          <T variant="caption" color={C.muted}>
            {expenses.filter((e) => e.status === 'Active').length} active ·{' '}
            {expenses.filter((e) => e.status === 'Voided').length} voided
          </T>
        </Panel>
      </View>
      <Panel title="Expense Listing">
        <Field
          placeholder="Search description, voucher, or employee"
          accessibilityLabel="Search expenses"
          icon="magnify"
          value={search}
          onChangeText={setSearch}
        />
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
          <View style={{ flex: 1, minWidth: 135 }}>
            <Select
              label="Category filter"
              value={category}
              onChange={setCategory}
              options={['All', ...categories].map((value) => ({
                value,
                label: value,
              }))}
            />
          </View>
          <View style={{ flex: 1, minWidth: 125 }}>
            <Select
              label="Status filter"
              value={status}
              onChange={setStatus}
              options={['All', 'Active', 'Voided'].map((value) => ({
                value,
                label: value,
              }))}
            />
          </View>
        </Row>
        <Button
          label="Clear filters"
          variant="ghost"
          onPress={() => {
            setSearch('');
            setFrom('');
            setTo('');
            setCategory('All');
            setStatus('All');
          }}
          style={{ alignSelf: 'flex-start' }}
        />
        {wide && (
          <Row
            style={{
              paddingBottom: 12,
              borderBottomWidth: 1,
              borderColor: C.border,
            }}
          >
            <T variant="caption" color={C.muted} style={{ flex: 2 }}>
              DESCRIPTION / VOUCHER
            </T>
            <T variant="caption" color={C.muted} style={{ flex: 1 }}>
              DATE / EMPLOYEE
            </T>
            <T variant="caption" color={C.muted} style={{ width: 104 }}>
              AMOUNT
            </T>
            <T variant="caption" color={C.muted} style={{ width: 80 }}>
              STATUS
            </T>
            <View style={{ width: 95 }} />
          </Row>
        )}
        {expenses.map((e) => (
          <View
            key={e.id}
            style={{
              borderBottomWidth: 1,
              borderColor: C.border,
              paddingBottom: 16,
              gap: 10,
            }}
          >
            <Row
              style={{
                alignItems: 'center',
                flexWrap: wide ? 'nowrap' : 'wrap',
              }}
            >
              <View
                style={{
                  flex: wide ? 2 : undefined,
                  width: wide ? undefined : '100%',
                  gap: 5,
                }}
              >
                <T variant="label">{e.description}</T>
                <T variant="caption" color={C.muted}>
                  {e.voucher} · {e.category}
                </T>
              </View>
              <View style={{ flex: 1, minWidth: 130, gap: 5 }}>
                <T variant="small">{e.date}</T>
                <T variant="caption" color={C.muted}>
                  {data.staff.find((s) => s.id === e.staffId)?.name}
                </T>
              </View>
              <T variant="h3" style={{ width: wide ? 104 : undefined }}>
                {money(e.amount)}
              </T>
              <View style={{ width: wide ? 80 : undefined }}>
                <Badge
                  color={e.status === 'Voided' ? C.danger : C.primary}
                  background={e.status === 'Voided' ? '#FDECEB' : C.mint}
                >
                  {e.status}
                </Badge>
              </View>
              <Button
                label="Details"
                variant="secondary"
                onPress={() => setDetailId(e.id)}
                style={{ width: wide ? 95 : undefined }}
              />
            </Row>
          </View>
        ))}
        {!expenses.length && (
          <Empty
            title="No expenses found"
            description="Change the filters or add a new expense."
            icon="wallet-outline"
          />
        )}
      </Panel>
      <Sheet
        visible={formOpen}
        title={editingId ? 'Edit Expense' : 'Add Expense'}
        subtitle={branch?.name}
        onClose={closeForm}
        footer={
          <>
            <Button label="Cancel" variant="secondary" onPress={closeForm} />
            <Button
              label="Save Expense"
              icon="content-save-outline"
              onPress={save}
            />
          </>
        }
      >
        <Field
          label="Description *"
          multiline
          value={draft.description}
          onChangeText={(description) => patch({ description })}
          placeholder="Describe the expense particulars"
          error={errors.description}
        />
        <Field
          label="Amount (₱) *"
          value={draft.amount}
          keyboardType="decimal-pad"
          onChangeText={(amount) => patch({ amount })}
          placeholder="0.00"
          error={errors.amount}
        />
        <Select
          label="Category"
          value={draft.category}
          onChange={(category) => patch({ category })}
          options={categories.map((value) => ({ value, label: value }))}
        />
        <Select
          label="Expense Made By *"
          value={draft.staffId}
          onChange={(staffId) => patch({ staffId })}
          searchable
          options={data.staff.map((s) => ({ value: s.id, label: s.name }))}
        />
        {errors.staff && <T color={C.danger}>{errors.staff}</T>}
        <Field
          label="Expense date"
          value={draft.date}
          onChangeText={(date) => patch({ date })}
          placeholder="YYYY-MM-DD"
          error={errors.date}
        />
        <Panel>
          <TotalsRow label="Branch" value={branch?.name || ''} />
          <TotalsRow
            label="Voucher Number"
            value={
              editingId
                ? data.expenses.find((e) => e.id === editingId)?.voucher || ''
                : 'Generated on save'
            }
          />
          <T variant="caption" color={C.muted}>
            A Voucher Number is automatically generated and linked to this
            expense upon saving.
          </T>
        </Panel>
      </Sheet>
      <Sheet
        visible={!!selected}
        title="Expense Details"
        subtitle={selected?.voucher}
        onClose={() => setDetailId(null)}
        footer={
          selected && (
            <>
              <Button
                label="Voucher preview"
                icon="file-document-outline"
                variant="secondary"
                onPress={() => {
                  const receipt = expenseReceipt(data, selected.id);
                  setDetailId(null);
                  demo.preview(receipt);
                }}
              />
              {selected.status === 'Active' && (
                <>
                  <Button
                    label="Edit Expense"
                    icon="pencil-outline"
                    onPress={() => openForm(selected)}
                  />
                  <Button
                    label="Void expense"
                    variant="danger"
                    onPress={() => {
                      setVoidId(selected.id);
                      setReason('');
                      setVoidError('');
                      setDetailId(null);
                    }}
                  />
                </>
              )}
            </>
          )
        }
      >
        {selected && (
          <>
            <Badge>{selected.status}</Badge>
            <T variant="h2">{selected.description}</T>
            <T variant="amount" color={C.primary}>
              {money(selected.amount)}
            </T>
            <TotalsRow label="Category" value={selected.category} />
            <TotalsRow
              label="Expense Made By"
              value={
                data.staff.find((s) => s.id === selected.staffId)?.name || ''
              }
            />
            <TotalsRow label="Date" value={selected.date} />
            <TotalsRow label="Branch" value={branch?.name || ''} />
            {selected.reason && (
              <T color={C.danger}>Void reason: {selected.reason}</T>
            )}
          </>
        )}
      </Sheet>
      <Sheet
        visible={!!voidId}
        title="Void Expense"
        subtitle="The voucher will stay in the local expense history."
        onClose={() => setVoidId(null)}
        narrow
        footer={
          <>
            <Button
              label="Keep expense"
              variant="secondary"
              onPress={() => setVoidId(null)}
            />
            <Button
              label="Confirm Void"
              variant="danger"
              onPress={voidExpense}
            />
          </>
        }
      >
        <T>
          Void this expense? Its amount will be removed from Total Expenses.
        </T>
        <Field
          label="Reason *"
          multiline
          value={reason}
          onChangeText={setReason}
          error={voidError}
        />
      </Sheet>
    </Page>
  );
}
