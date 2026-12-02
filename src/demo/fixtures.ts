import {
  bookingReceipt,
  bookingTotals,
  CASHIER,
  DEMO_DATE,
  DEMO_NOW,
  DemoData,
  money,
  newBookingDraft,
  RoomStatus,
} from './model';

// This is the replaceable mock repository. No screen loads data over the network.
export function createDemoData(): DemoData {
  const branches = [
    {
      id: 'lucena',
      name: 'Lucena Main',
      address: 'Quezon Avenue, Brgy. 8, Lucena City, Quezon',
      short: 'LUC',
    },
    {
      id: 'tayabas',
      name: 'Tayabas Branch',
      address: 'J.P. Rizal Street, Tayabas City, Quezon',
      short: 'TAY',
    },
  ];
  const catalogue = [
    ['Tapsilog', 'Meals', 165, 'food-steak', '#F5EBDF', 'Kitchen'],
    ['Longsilog', 'Meals', 145, 'food-drumstick', '#FCEDE2', 'Kitchen'],
    [
      'Chicken Adobo',
      'Meals',
      180,
      'food-drumstick-outline',
      '#FAEDD9',
      'Kitchen',
    ],
    ['Pancit Canton', 'Meals', 135, 'noodles', '#F2EAD9', 'Kitchen'],
    ['Brewed Coffee', 'Beverages', 65, 'coffee-outline', '#E9DDD3', 'Counter'],
    ['Iced Latte', 'Beverages', 110, 'coffee', '#F0E1CF', 'Counter'],
    [
      'Bottled Water',
      'Beverages',
      30,
      'bottle-water-outline',
      '#E2F0F9',
      'Counter',
    ],
    [
      'Coca-Cola',
      'Beverages',
      55,
      'bottle-soda-classic-outline',
      '#F9E4E1',
      'Counter',
    ],
    ['French Fries', 'Snacks', 95, 'french-fries', '#FFF1D5', 'Kitchen'],
    ['Club Sandwich', 'Snacks', 140, 'hamburger', '#E9F1D9', 'Kitchen'],
    ['Extra Rice', 'Meals', 35, 'rice', '#EEEBE3', 'Kitchen'],
    [
      'Toiletry Kit',
      'Essentials',
      85,
      'bottle-tonic-outline',
      '#E4EFE9',
      'Counter',
    ],
    [
      'Fresh Towel',
      'Essentials',
      60,
      'paper-roll-outline',
      '#E8E9F2',
      'Counter',
    ],
    ['Orange Juice', 'Beverages', 75, 'cup-outline', '#FFF0D8', 'Counter'],
  ] as const;
  const products = branches.flatMap((branch, b) =>
    catalogue.map(([name, category, price, icon, color, station], i) => ({
      id: `${branch.id}-p${i + 1}`,
      branchId: branch.id,
      name,
      category,
      price: price + (b && i < 4 ? 10 : 0),
      stock: i === 12 ? 0 : 24 + i * 3 + b * 7,
      icon,
      color,
      station,
    })),
  );
  const staff = [
    CASHIER,
    { id: 'staff-2', name: 'Juan Dela Cruz', role: 'Front Desk' },
    { id: 'staff-3', name: 'Ana Reyes', role: 'Housekeeping' },
    { id: 'staff-4', name: 'Paolo Garcia', role: 'Kitchen' },
    { id: 'staff-5', name: 'Liza Mendoza', role: 'Supervisor' },
  ];
  const statuses: RoomStatus[] = [
    'Available',
    'Occupied',
    'Reserved',
    'Grace period',
    'Freeze Hours',
    'Maintenance',
    'Housekeeping',
    'Available',
    'Occupied',
    'Available',
    'Reserved',
    'Available',
  ];
  const rooms = branches.flatMap((branch, b) =>
    statuses.map((status, i) => ({
      id: `${branch.id}-r${i + 1}`,
      branchId: branch.id,
      number: String(101 + b * 100 + i),
      type: i % 3 === 0 ? 'Deluxe' : 'Standard',
      status,
      notes:
        status === 'Maintenance'
          ? 'Air conditioning inspection. Assigned to maintenance team.'
          : status === 'Housekeeping'
            ? 'Linen change and room sanitation in progress.'
            : '',
    })),
  );
  const bookings: DemoData['bookings'] = [];
  for (const branch of branches) {
    const names = [
      'Miguel Ramos',
      'Isabella Cruz',
      'Carlo Bautista',
      'Sofia Reyes',
      'Gabriel Lim',
      'Andrea Torres',
    ];
    rooms
      .filter(
        (r) =>
          r.branchId === branch.id &&
          ['Occupied', 'Reserved', 'Grace period', 'Freeze Hours'].includes(
            r.status,
          ),
      )
      .forEach((room, i) => {
        const draft = {
          ...newBookingDraft(),
          guest: names[i],
          hours: 12,
          notes: i === 0 ? 'Quiet room requested. Two key cards issued.' : '',
          date: room.status === 'Reserved' ? '2026-12-19' : DEMO_DATE,
          time: room.status === 'Reserved' ? '15:00' : '08:00',
        };
        const checkIn =
          room.status === 'Reserved'
            ? '2026-12-19T15:00:00+08:00'
            : room.status === 'Grace period'
              ? '2026-12-18T01:45:00+08:00'
              : room.status === 'Freeze Hours'
                ? '2026-12-18T01:00:00+08:00'
                : '2026-12-18T08:00:00+08:00';
        bookings.push({
          id: `BK-${branch.short}-${String(i + 1).padStart(4, '0')}`,
          branchId: branch.id,
          roomId: room.id,
          status: room.status === 'Reserved' ? 'Reserved' : 'Active',
          draft,
          checkIn,
          paid: 0,
          transfers: [],
          orders:
            i === 0
              ? [
                  {
                    id: `OS-${branch.short}-001`,
                    date: DEMO_NOW,
                    notes: 'Deliver to room',
                    items: [
                      {
                        id: `${branch.id}-item1`,
                        productId: `${branch.id}-p1`,
                        name: 'Tapsilog',
                        price: 165,
                        quantity: 2,
                        station: 'Kitchen',
                        cancelled: false,
                      },
                      {
                        id: `${branch.id}-item2`,
                        productId: `${branch.id}-p7`,
                        name: 'Bottled Water',
                        price: 30,
                        quantity: 2,
                        station: 'Counter',
                        cancelled: false,
                      },
                    ],
                  },
                ]
              : [],
        });
      });
    bookings.push({
      id: `BK-${branch.short}-CANCELLED`,
      branchId: branch.id,
      roomId: `${branch.id}-r10`,
      status: 'Cancelled',
      draft: {
        ...newBookingDraft(),
        guest: 'Marco Villanueva',
        hours: 12,
        date: '2026-12-17',
        time: '08:00',
      },
      checkIn: '2026-12-17T08:00:00+08:00',
      paid: 0,
      orders: [],
      transfers: [],
      cancellation: 'Guest cancelled travel plans. Approved by Liza Mendoza.',
    });
  }
  const transactions: DemoData['transactions'] = [];
  for (const branch of branches)
    for (const year of [2024, 2025, 2026])
      for (let month = 1; month <= 12; month++) {
        [2, 5, 8, 11, 14, 17].forEach((day, i) => {
          for (let order = 0; order < 3; order++) {
            const product = products.filter((p) => p.branchId === branch.id)[
              (i * 2 + order + month) % 12
            ];
            const quantity = 2 + ((month + i + order) % 5);
            const total = product.price * quantity;
            transactions.push({
              id: `SALE-${branch.short}-${year}${month}-${day}-${order}`,
              branchId: branch.id,
              date: `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}T10:00:00+08:00`,
              kind: order === 2 && i % 2 === 0 ? 'Credit' : 'Sale',
              total,
              customer: order === 2 ? 'Juan Dela Cruz' : 'Walk-in customer',
              lines: [
                {
                  productId: product.id,
                  name: product.name,
                  quantity,
                  price: product.price,
                },
              ],
              payments:
                order === 2
                  ? []
                  : [
                      {
                        id: 'seed',
                        method: 'Cash',
                        amount: String(total),
                        reference: '',
                      },
                    ],
            });
          }
          const date = `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
          const completed = {
            id: `BK-${branch.short}-${year}${month}-${day}`,
            branchId: branch.id,
            roomId: `${branch.id}-r10`,
            status: 'Completed' as const,
            draft: {
              ...newBookingDraft(),
              guest: ['Elena Flores', 'Rafael Santos', 'Bianca Tan'][i % 3],
              hours: i % 2 ? 12 : 3,
              date,
              time: '00:00',
            },
            checkIn: `${date}T00:00:00+08:00`,
            orders: [],
            transfers: [],
            paid: 0,
          };
          completed.paid = bookingTotals(
            completed,
            rooms.find((r) => r.id === completed.roomId),
          ).total;
          bookings.push(completed);
          transactions.push({
            id: `ROOM-${completed.id}`,
            branchId: branch.id,
            date: `${date}T12:00:00+08:00`,
            kind: 'Booking',
            total: completed.paid,
            customer: completed.draft.guest,
            lines: [],
            payments: [
              {
                id: 'seed',
                method: 'Cash',
                amount: String(completed.paid),
                reference: '',
              },
            ],
          });
        });
      }
  const expenses: DemoData['expenses'] = branches.flatMap(
    (branch) =>
      [
        {
          id: `EXP-${branch.short}-001`,
          branchId: branch.id,
          date: DEMO_DATE,
          description: 'Housekeeping supplies and disinfectant',
          amount: branch.id === 'lucena' ? 1250 : 980,
          category: 'Supplies',
          staffId: 'staff-3',
          voucher: `DV-${branch.short}-001`,
          status: 'Active',
        },
        {
          id: `EXP-${branch.short}-002`,
          branchId: branch.id,
          date: '2026-12-17',
          description: 'Fresh produce for kitchen',
          amount: 2380,
          category: 'Kitchen',
          staffId: 'staff-4',
          voucher: `DV-${branch.short}-002`,
          status: 'Active',
        },
        {
          id: `EXP-${branch.short}-003`,
          branchId: branch.id,
          date: '2026-12-15',
          description: 'Emergency plumbing repair',
          amount: 850,
          category: 'Repairs',
          staffId: 'staff-5',
          voucher: `DV-${branch.short}-003`,
          status: 'Active',
        },
        {
          id: `EXP-${branch.short}-004`,
          branchId: branch.id,
          date: '2026-12-14',
          description: 'Duplicate supply request',
          amount: 450,
          category: 'Supplies',
          staffId: 'staff-3',
          voucher: `DV-${branch.short}-004`,
          status: 'Voided',
          reason: 'Duplicate voucher',
        },
      ] as DemoData['expenses'],
  );
  for (const branch of branches)
    for (const year of [2024, 2025, 2026])
      for (let month = 1; month <= 12; month++) {
        if (year === 2026 && month === 12) continue;
        const date = `${year}-${String(month).padStart(2, '0')}-15`;
        expenses.push({
          id: `EXP-${branch.short}-${year}${month}`,
          branchId: branch.id,
          date,
          description: 'Monthly housekeeping supplies',
          amount: 800 + month * 35,
          category: 'Supplies',
          staffId: 'staff-3',
          voucher: `DV-${branch.short}-${year}${month}`,
          status: 'Active',
        });
      }
  const data: DemoData = {
    branches,
    products,
    staff,
    rooms,
    bookings,
    transactions,
    expenses,
    held: [],
    queue: [],
    receipts: [],
  };
  // Keep completed fixture payments aligned with the very same rate calculator used in the UI.
  data.bookings = data.bookings.map((b) =>
    b.status === 'Completed'
      ? {
          ...b,
          paid: bookingTotals(
            b,
            rooms.find((r) => r.id === b.roomId),
          ).total,
        }
      : b,
  );
  for (const branch of branches) {
    const active = data.bookings.find(
      (b) => b.branchId === branch.id && b.status === 'Active',
    )!;
    const checkin = bookingReceipt(data, active, 'Check-in Receipt');
    const sales = data.transactions
      .filter(
        (t) =>
          t.branchId === branch.id &&
          t.date.startsWith('2026-12') &&
          ['Sale', 'Credit'].includes(t.kind),
      )
      .slice(0, 3)
      .map((t) => ({
        id: t.id,
        branchId: branch.id,
        title:
          t.kind === 'Credit' ? 'Employee Credit Voucher' : 'Sales Receipt',
        date: t.date,
        total: t.total,
        lines: [
          { label: 'Ordered by', value: t.customer },
          ...t.lines.map((l) => ({
            label: `${l.quantity} × ${l.name}`,
            value: money(l.quantity * l.price),
          })),
        ],
      }));
    data.receipts.push(checkin, ...sales);
    data.queue.push({
      id: `PRINT-${branch.short}-001`,
      receipt: checkin,
      status: 'Queued',
    });
  }
  return data;
}
