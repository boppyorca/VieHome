# Phiếu Trọ (Boarding House Management)

Cloud-synced, offline-capable application for boarding-house landlords (`1 User = 1 Landlord`) to manage houses, rooms, monthly utility meter readings with OCR proof, public tenant invoice links, automated VietQR collection, debt rollover, and multi-month revenue reports.

## Language

### Property & Tenancy

**Landlord** (`Landlord`):
The single authenticated owner account (`1 User = 1 Landlord`) that owns all **Houses**, **Rooms**, **Room Cycles**, and **Payout Banks** in their workspace.
_Avoid_: Organization, workspace member, tenant account

**House** (`House`):
A physical boarding-house building or row (`dãy trọ`) owned by the **Landlord**, optionally carrying its own bank override for **VietQR**.
_Avoid_: Property, building, branch, block

**Room** (`Room`):
A rentable unit inside a **House** (or unassigned), holding baseline meter readings, schedule days (`meterDay`, `collectDay`), contract end date, deposit, and optional room-level utility tariff overrides.
_Avoid_: Unit, apartment, slot

**Room Status** (`RoomStatus`):
One of three lifecycle states of a **Room**: `occupied` (active tenant), `vacant` (empty, excluded from billing), or `archived` (soft-hidden while preserving historical **Room Cycles**).
_Avoid_: Active/inactive flag, deleted room

### Billing, Meter Proof & Cycles

**Room Cycle** (`RoomCycle`):
A single billing period for an `occupied` **Room**, holding **Snapshot Inputs**, meter readings, meter proof photos, **Derived Totals**, Zalo dispatch state, and aggregated collection status. At most one **Room Cycle** per **Room** has `status: 'open'`.
_Avoid_: Bill, monthly record, ledger row, period

**Snapshot Input**:
A field copied from **Room** onto a **Room Cycle** when opened (`rent`, `extraFees`, `discount`, `residentsCount`, `prevElectric`, `currElectric`, `prevWater`, `currWater`, `trackWaterMeter`, `priorDebt`) so historical invoices never mutate when future room terms change.
_Avoid_: Cached room field

**Derived Total**:
A calculated monetary field on a **Room Cycle** (`electricCost`, `waterCost`, `waterDrainageCost`, `waterVatCost`, `extraFeesTotal`, `totalAmount`), produced exclusively by `recalculateCycle`.
_Avoid_: Manual total, inline sum

**Meter Completeness**:
The condition (`isCycleMeterComplete`) where an open **Room Cycle** has valid `currElectric >= prevElectric` and (unless water is `flat` or untracked) `currWater >= prevWater`, unlocking invoice dispatch and collection.
_Avoid_: Ready flag, closed meter

**Anomaly Guard**:
An inline check during meter entry that warns the **Landlord** when a **Room's** electric or water consumption is `0` or exceeds `200%` of that **Room's** rolling 3-cycle average.
_Avoid_: Meter error, hard cap

**Frozen Sent Invoice**:
An open **Room Cycle** with `invoiceSent: true`. Account-wide default tariff edits skip **Frozen Sent Invoices** so amounts already sent to tenants via Zalo do not silently drift; direct meter or room edits that alter `totalAmount` unfreeze it (`invoiceSent = false`) and warn the **Landlord** to resend.
_Avoid_: Locked cycle, finalized bill

**Prior Debt** (`priorDebt`):
The unpaid balance (`totalAmount - paidAmount`) carried forward automatically into the next **Room Cycle** when closing the current cycle via single or batch cycle rollover. A negative balance (from overpayment) becomes a **Prepaid Credit**.
_Avoid_: Arrears, unpaid carry, balance forward

**Prepaid Credit**:
A surplus from an overpaid **Room Cycle** (`paidAmount > totalAmount`) carried forward as a deduction on the next **Room Cycle**.
_Avoid_: Wallet balance, refund hold

**Unmatched Transfer**:
An incoming bank transfer received via SePay webhook whose memo lacks a valid **Payment Code**, held in an inbox until the **Landlord** assigns it to a **Room Cycle** as a **Payment Entry**.
_Avoid_: Orphan payment, failed webhook

### Dispatch, Sync & Collection

**Payout Bank** (`BankConfig`):
The resolved Napas bank BIN, account number, and holder name (`resolvePayoutBank`) used to render **VietQR**—preferring a **House** custom bank override when configured, otherwise the **Landlord** default.
_Avoid_: Landlord bank, receiving wallet

**Payment Code**:
A short, diacritic-free unique token per **Room Cycle** (e.g. `PT 8K3M`) embedded in the **VietQR** transfer memo so incoming bank webhooks match the exact invoice automatically.
_Avoid_: Reference string, invoice hash

**Payment Entry**:
An immutable, append-only record of a single collection event (manual cash/transfer entry by the **Landlord** or automated bank webhook) credited toward a **Room Cycle**. Summing **Payment Entries** yields `paidAmount`.
_Avoid_: Balance overwrite, partial flag

**Public Invoice Link**:
A read-only, capability-token web URL (`/p/<token>`) shared via Zalo that lets a tenant view their **Room Cycle** breakdown, meter proof photos, **VietQR**, and bank-app deep link without installing the app or logging in.
_Avoid_: Tenant portal, guest login

**Invoice Image Card** (`InvoiceImageCard`):
The fixed-light-palette visual receipt card rendered inside `ViewShot` for PNG sharing, displaying itemized **Derived Totals** and a **VietQR** code for the remaining balance (`remaining > 0 ? remaining : totalAmount`).
_Avoid_: Invoice component, receipt modal

**Outbox Mutation**:
A queued domain command persisted locally when offline and replayed in order against atomic cloud RPCs upon reconnection so offline hallway edits never overwrite concurrent cloud state.
_Avoid_: Full-state sync, JSON blob push

**Walk Queue**:
The floor-and-room-ordered sequence of `occupied` **Rooms** in `WalkScreen` whose open **Room Cycle** has not yet reached **Meter Completeness**.
_Avoid_: Meter checklist, tour list
