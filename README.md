# Ayos Negosyo · Cashier Demo

A runnable Expo / React Native interface for reviewing the cashier workflow:
**Login → Choose Branch → Cashier Dashboard → POS / Booking Board / Expenses.**

All business data and interactions are local and in memory. There are no API requests,
authentication tokens, database changes, payment integrations, or printer connections.
The earlier users API screen and forwarding endpoint have been removed.

## Run

```sh
npm install
npx expo start
```

Press **w** for the web preview, or open the project in an SDK 58-compatible Expo Go /
development build. Portrait and landscape are enabled. Inter font files, icons, and the
Ayos Negosyo logo are bundled locally.

## Demo credentials

| Field                               | Value                              |
| ----------------------------------- | ---------------------------------- |
| Email/Username                      | `cashier@ayos.demo` (or `cashier`) |
| Password                            | `Cashier123!`                      |
| Void Password for booking approvals | `DEMO123`                          |
| Cashier                             | Maria Santos                       |
| Promo code                          | `AYOS10`                           |

“Use demo credentials” fills the login form and local verification checkbox.
Login still opens branch selection before the dashboard. Remember Me is a visual,
session-only demonstration; it does not persist credentials.

**Reset:** choose **Reset demo data** in the sidebar, mobile navigation, workspace menu,
or branch-selection screen. Confirm the reset to restore all fixtures. Logout clears the
session and restores fixtures. Reloading/restarting the app also resets the in-memory demo.

## Reviewable workflows

- **Branches:** Lucena Main and Tayabas Branch have separate products, stock, rooms,
  sales, employee credits, expenses, held carts, order slips, receipts, and print queues.
  Switching branches confirms before discarding an active cart or unsaved booking edit.
- **Dashboard:** exactly five cashier summary cards, daily sales chart, interactive
  month/year selectors, top products, and room counts. Totals derive from the same
  transactions and expenses used throughout the app. Historical datasets cover 2024–2026.
- **POS:** search/categories, stock-aware cart, item discounts, Sale/Credit modes,
  promo apply/clear, service charge, percent/fixed discounts, company discount types,
  searchable staff linking, multiple payments, insufficient-payment validation, change,
  hold/resume, receipt/credit voucher previews, and simulated queue printing.
- **Rooms:** all 12 rooms per branch cover Available, Occupied, Reserved, Grace period,
  Freeze Hours, Maintenance, and Housekeeping. Search, status counts, and dated history
  filters work locally. Maintenance/housekeeping tiles show operational information.
- **Bookings:** check-in/reservation forms, guest count/extra charges, backdated arrivals,
  Senior/PWD rows, guest details, fixed-clock timers, save/discard edits, room products and
  custom charges, kitchen/counter order slips, approved item/slip cancellation, transfers,
  booking/reservation cancellation, settlement, checkout, and receipt previews.
- **Expenses:** branch filters, search, details, positive-amount validation, create/edit,
  responsible employee, automatic voucher references, voucher previews, and reasoned voids.
- **Utilities:** cashier reminders, Print Queue, and Order Slips. Print Now and print-all
  only simulate printing. Printed jobs remain visible for review.

## Fixed demo clock and rates

Operational timers use **December 18, 2026, 2:00 PM, Asia/Manila**. Time does not advance,
so occupied/grace/frozen examples remain meaningful between reviews. New transactions
use this same fixture date. The operating-system date does not affect the samples.

| Demo room duration |  Standard |    Deluxe |
| ------------------ | --------: | --------: |
| 3 hours            |   ₱450.00 |   ₱650.00 |
| 12 hours           | ₱1,100.00 | ₱1,300.00 |
| 24 hours           | ₱1,800.00 | ₱2,000.00 |

Two guests are included; additional guests cost **₱150.00 each**.
Regular discount is 0%; Senior Citizen and PWD are **10% sample company rates**.
`AYOS10` gives a further 10% demo discount. These examples are **not verified business,
tax, or legal rules**. Review the real company rules before connecting a backend.

POS discounts are applied sequentially: per-product → type → other → promo.
Currency is rounded to cents at each step. Service charge is a fixed peso amount added
after discounts. Non-cash payments require references and cannot exceed the total;
cash overpayment produces change. Credit mode collects no immediate payment.

Checkout and active-booking cancellation send a room to Housekeeping. Reservation
cancellation releases it to Available. Cancelled orders restore mock stock and retain
their audit text. A transfer applies the target room’s configured rate; the source room
goes to Housekeeping. Closed/cancelled booking records and room records are retained.

## Structure and later integration

- `src/demo/fixtures.ts`: replaceable local mock repository.
- `src/demo/model.ts`: types, currency, discounts, room rates, timers, and receipt helpers.
- `src/demo/mutations.ts`: booking/order/room lifecycle transformations.
- `src/demo/store.tsx`: shared session, cart, data mutations, confirmations, previews, feedback.
- `src/ui/`: centralized palette, reusable controls, responsive shell, booking form.
- `src/screens/`: actual interactive screens.
- `src/app/`: Expo Router routes and layouts only.

Replace the mock repository and state actions with API-backed implementations in a later
phase. UI components do not call a backend. No environment variables are needed.

## Website references and visual assumptions

Inspected the local website at `D:\xampp\htdocs\ayos-negosyo`, including:

- Login/branch views, auth layout, header/sidebar, and `AdminTemplateProvider`.
- Cashier dashboard, POS, booking board/detail, and expense views.
- `_admin-colors.scss`, `_admin-login.scss`, `admin-control.css`, and the public logo.

The green/teal palette, menu hierarchy, field names, footer credit, dashboard cards,
room colors, approval fields, and action wording follow those sources. The local rendered
website returned **Site restricted**, so authenticated rendered screens/screenshots were
unavailable. This is a mobile adaptation, not a claimed pixel-for-pixel visual match.

Branch names/addresses, staff, inventory, guest information, transactions, and rates are
fictional fixtures. A company-specific banner/logo was unavailable; the website’s Ayos
Negosyo system logo is used. Product imagery uses clearly styled local icon placeholders.
The demo cashier is explicitly assumed to have the conditional Print Queue and Order Slips
permissions supported by the website provider. No administrative menus are exposed.

Navigation uses a sidebar at 1024+ window width and bottom navigation plus a drawer below
that. Screen grids use measured usable content width. POS can split at 680 usable units;
narrower screens switch between Products and Cart. Dialogs become full-screen on phones,
with scrollable forms, keyboard avoidance, safe areas, and 48-unit action targets.

## Validation

```sh
npx expo lint
npx tsc --noEmit
npm run test:demo
```

The domain checks cover currency rounding, sequential discounts, booking-history
reconciliation, order stock restoration, transfer, checkout, cancellation, date validation,
and reset isolation. Browser review scripts are in `scripts/review/`; they use a locally
running headless Chromium browser with its debugging port on 9222 and the Expo preview
on 8082. Screenshots/reports are written to ignored `.review/`.

The interface is reviewed at **360, 390, 768, 1024, and 1280** logical-unit widths,
including rotation with an active cart and phone forms/receipt previews. Browser checks
do not substitute for final iOS/Android device and native-keyboard acceptance testing.
