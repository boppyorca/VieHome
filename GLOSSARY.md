# Phiếu Trọ (Boarding House Management)

Local-first application for boarding-house landlords to manage houses, rooms, monthly utility meter readings, VietQR invoices, Zalo dispatch, debt rollover, and multi-month revenue reports.

## Language

### Property & Tenancy

**House** (`House`):
A physical boarding-house building or row (`dãy trọ`) owned by the landlord, optionally carrying its own bank override for **VietQR**.
_Avoid_: Property, building, branch, block

**Room** (`Room`):
A rentable unit inside a **House** (or unassigned), holding baseline meter readings, schedule days (`meterDay`, `collectDay`), contract end date, deposit, and optional room-level utility tariff overrides.
_Avoid_: Unit, apartment, slot

**Room Status** (`RoomStatus`):
One of three lifecycle states of a **Room**: `occupied` (active tenant), `vacant` (empty, excluded from billing), or `archived` (soft-hidden while preserving historical **Room Cycles**).
_Avoid_: Active/inactive flag, deleted room

### Billing & Cycles

**Room Cycle** (`RoomCycle`):
A single billing period for an `occupied` **Room**, holding both **Snapshot Inputs**, meter readings, **Derived Totals**, Zalo dispatch state, and collection amounts. At most one **Room Cycle** per **Room** has `status: 'open'`.
_Avoid_: Bill, monthly record, ledger row, period

**Snapshot Input**:
A field copied from **Room** onto a **Room Cycle** when opened (`rent`, `extraFees`, `discount`, `residentsCount`, `prevElectric`, `prevWater`, `trackWaterMeter`, `priorDebt`) so historical invoices never mutate when future room terms change.
_Avoid_: Cached room field

**Derived Total**:
A calculated monetary field on a **Room Cycle** (`electricCost`, `waterCost`, `waterDrainageCost`, `waterVatCost`, `extraFeesTotal`, `totalAmount`), produced exclusively by `recalculateCycle`.
_Avoid_: Manual total, inline sum

**Meter Completeness**:
The condition (`isCycleMeterComplete`) where an open **Room Cycle** has valid `currElectric >= prevElectric` and (unless water is `flat` or untracked) `currWater >= prevWater`, unlocking invoice dispatch and collection.
_Avoid_: Ready flag, closed meter

**Frozen Sent Invoice**:
An open **Room Cycle** with `invoiceSent: true`. Account-wide default tariff edits skip **Frozen Sent Invoices** so amounts already sent to tenants via Zalo do not silently drift; direct meter or room edits that alter `totalAmount` unfreeze it (`invoiceSent = false`) and warn the landlord to resend.
_Avoid_: Locked cycle, finalized bill

**Prior Debt** (`priorDebt`):
The unpaid balance (`totalAmount - paidAmount`) carried forward automatically into the next **Room Cycle** when closing the current cycle via `openNextRoomCycle`.
_Avoid_: Arrears, unpaid carry, balance forward

### Dispatch & Collection

**Payout Bank** (`BankConfig`):
The resolved Napas bank BIN, account number, and holder name (`resolvePayoutBank`) used to render **VietQR**—preferring a **House** custom bank override when configured, otherwise the account default.
_Avoid_: Landlord bank, receiving wallet

**Invoice Image Card** (`InvoiceImageCard`):
The fixed-light-palette visual receipt card rendered inside `ViewShot` for PNG sharing, displaying itemized **Derived Totals** and a **VietQR** code for the remaining balance (`remaining > 0 ? remaining : totalAmount`).
_Avoid_: Invoice component, receipt modal

**Walk Queue**:
The floor-and-room-ordered sequence of `occupied` **Rooms** in `WalkScreen` whose open **Room Cycle** has not yet reached **Meter Completeness**.
_Avoid_: Meter checklist, tour list
