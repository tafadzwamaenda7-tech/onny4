import { useState } from "react";
import { Link } from "@tanstack/react-router";
import {
  Building2,
  Check,
  ChevronRight,
  CircleAlert,
  KeyRound,
  Plus,
  Receipt,
  ShieldCheck,
  Trash2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { DriverShell } from "@/components/driver-shell";
import { useDriverState } from "@/components/driver-state";
import { EvidencePicker, AttachmentLink } from "@/components/evidence-picker";
import { Choice, ConfirmDialog, Field, Notice, OpsHeading, Panel, Tag } from "@/components/ops-ui";
import {
  cashTotals,
  companyAccount,
  DEMO_AS_OF_LABEL,
  expensesTotal,
  hiresIncome,
  money,
  SAMPLE_TODAY,
  type ExpenseCategory,
} from "@/lib/fleet-sample";
import { sampleTrips, tripSummary } from "@/lib/driver-sample";
import { can } from "@/lib/permissions";

const categories: ExpenseCategory[] = [
  "Fuel",
  "Maintenance",
  "Tyres",
  "Compliance",
  "Tracker",
  "Fines",
  "Hire costs",
  "Other",
];

function formatDate(iso: string) {
  return new Date(`${iso}T00:00:00`).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
  });
}

function CashDialog({ onClose }: { onClose: (saved: boolean) => void }) {
  const { drivers, recordCash } = useDriverState();
  const [driverId, setDriverId] = useState(drivers[0]?.id ?? "");
  const [amount, setAmount] = useState("");
  const [source, setSource] = useState<"Cash fares" | "Hire deposit">("Cash fares");
  const [note, setNote] = useState("");
  const [photo, setPhoto] = useState("");
  const [photoName, setPhotoName] = useState("");
  const [error, setError] = useState("");

  return (
    <Dialog open onOpenChange={(value) => !value && onClose(false)}>
      <DialogContent>
        <DialogTitle>Record driver cash</DialogTitle>
        <DialogDescription>
          Drivers write down cash they collected. Accounting banks it into the company account.
        </DialogDescription>
        <form
          className="ops-form"
          onSubmit={(event) => {
            event.preventDefault();
            const value = Number(amount);
            if (!driverId || !Number.isFinite(value) || value <= 0) {
              setError("Choose a driver and enter an amount above zero.");
              return;
            }
            recordCash({
              driverId,
              amount: value,
              source,
              note,
              ...(photo ? { photo, photoName } : {}),
            });
            onClose(true);
          }}
        >
          <Field label="Driver">
            <Choice
              label="Driver"
              value={driverId}
              onChange={setDriverId}
              options={drivers
                .filter((driver) => driver.status !== "invited")
                .map((driver) => ({ value: driver.id, label: `${driver.name} · ${driver.id}` }))}
            />
          </Field>
          <div className="ops-form-row">
            <Field label="Amount · USD">
              <Input
                type="number"
                min={0}
                step="0.01"
                value={amount}
                placeholder="0.00"
                onChange={(event) => setAmount(event.target.value)}
              />
            </Field>
            <Field label="Source">
              <Choice
                label="Cash source"
                value={source}
                onChange={(value) => setSource(value as "Cash fares" | "Hire deposit")}
                options={[
                  { value: "Cash fares", label: "Cash fares" },
                  { value: "Hire deposit", label: "Hire deposit" },
                ]}
              />
            </Field>
          </div>
          <Field label="Note">
            <Input
              value={note}
              maxLength={100}
              placeholder="e.g. CBD shift · 13 Nov"
              onChange={(event) => setNote(event.target.value)}
            />
          </Field>
          <EvidencePicker
            label="Proof of cash"
            allowFiles
            value={photo || undefined}
            name={photoName || undefined}
            onChange={(value, fileName) => {
              setPhoto(value);
              setPhotoName(fileName);
            }}
            hint="Photograph the cash sheet or upload it as a PDF."
          />
          {error && <p className="form-error">{error}</p>}
          <Button type="submit">
            <KeyRound />
            Record cash
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function ExpenseDialog({ onClose }: { onClose: (saved: boolean) => void }) {
  const { vehicles, logExpense } = useDriverState();
  const [date, setDate] = useState(SAMPLE_TODAY);
  const [vehicleId, setVehicleId] = useState("");
  const [category, setCategory] = useState<ExpenseCategory>("Fuel");
  const [note, setNote] = useState("");
  const [amount, setAmount] = useState("");
  const [paidFrom, setPaidFrom] = useState<"Company" | "EcoCash" | "Driver float">("Company");
  const [receipt, setReceipt] = useState("");
  const [receiptName, setReceiptName] = useState("");
  const [error, setError] = useState("");

  return (
    <Dialog open onOpenChange={(value) => !value && onClose(false)}>
      <DialogContent>
        <DialogTitle>Record an expense</DialogTitle>
        <DialogDescription>
          Fuel, tyres, garage, compliance, fines — with a proof reference for accounting.
        </DialogDescription>
        <form
          className="ops-form"
          onSubmit={(event) => {
            event.preventDefault();
            const value = Number(amount);
            if (!note.trim() || !Number.isFinite(value) || value <= 0) {
              setError("Add a description and an amount above zero.");
              return;
            }
            logExpense({
              date,
              vehicleId: vehicleId || null,
              category,
              note: note.trim(),
              amount: value,
              paidFrom,
              ...(receipt ? { receipt, receiptName } : {}),
            });
            onClose(true);
          }}
        >
          <div className="ops-form-row">
            <Field label="Date">
              <Input
                type="date"
                value={date}
                max={SAMPLE_TODAY}
                onChange={(event) => setDate(event.target.value)}
              />
            </Field>
            <Field label="Vehicle">
              <Choice
                label="Vehicle"
                value={vehicleId}
                onChange={setVehicleId}
                options={[
                  { value: "", label: "Fleet-wide" },
                  ...vehicles.map((vehicle) => ({
                    value: vehicle.id,
                    label: vehicle.plate,
                  })),
                ]}
              />
            </Field>
          </div>
          <div className="ops-form-row">
            <Field label="Category">
              <Choice
                label="Expense category"
                value={category}
                onChange={(value) => setCategory(value as ExpenseCategory)}
                options={categories.map((item) => ({ value: item, label: item }))}
              />
            </Field>
            <Field label="Amount · USD">
              <Input
                type="number"
                min={0}
                step="0.01"
                value={amount}
                placeholder="0.00"
                onChange={(event) => setAmount(event.target.value)}
              />
            </Field>
          </div>
          <Field label="Description">
            <Input
              value={note}
              maxLength={120}
              placeholder="e.g. Fuel · 38 L · Shell Borrowdale"
              onChange={(event) => setNote(event.target.value)}
            />
          </Field>
          <Field label="Paid from">
            <Choice
              label="Paid from"
              value={paidFrom}
              onChange={(value) => setPaidFrom(value as "Company" | "EcoCash" | "Driver float")}
              options={[
                { value: "Company", label: "Company account" },
                { value: "EcoCash", label: "EcoCash" },
                { value: "Driver float", label: "Driver float" },
              ]}
            />
          </Field>
          <EvidencePicker
            label="Receipt"
            allowFiles
            value={receipt || undefined}
            name={receiptName || undefined}
            onChange={(value, fileName) => {
              setReceipt(value);
              setReceiptName(fileName);
            }}
            hint="Photograph the receipt or upload it as a PDF."
          />
          {error && <p className="form-error">{error}</p>}
          <Button type="submit">
            <Receipt />
            Save expense
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export function MoneyPage() {
  const {
    drivers,
    vehicles,
    cashRecords,
    expenses,
    hires,
    settlements,
    markCashBanked,
    bankAllCash,
    deleteExpense,
    activeRole,
  } = useDriverState();
  const canRecordCash = can(activeRole, "cash.record");
  const canBank = can(activeRole, "cash.bank");
  const canExpense = can(activeRole, "expenses.manage");
  const canDispatch = can(activeRole, "dispatch.manage");
  const [cashOpen, setCashOpen] = useState(false);
  const [expenseOpen, setExpenseOpen] = useState(false);
  const [expensePending, setExpensePending] = useState<{
    id: string;
    note: string;
    amount: number;
  } | null>(null);
  const [notice, setNotice] = useState("");

  const cash = cashTotals(cashRecords);
  const spend = expensesTotal(expenses);
  const bookingValue = hiresIncome(hires);
  const fares = tripSummary(sampleTrips);
  const pending = settlements.find((item) => item.status === "pending");
  const unbanked = cashRecords.filter(
    (record) => record.status === "pending" || record.status === "overdue",
  );

  const sortedCash = [...cashRecords].sort((a, b) => b.date.localeCompare(a.date));
  const cashMonths: Array<{
    key: string;
    label: string;
    total: number;
    outstanding: number;
    items: typeof cashRecords;
  }> = [];
  for (const record of sortedCash) {
    const key = record.date.slice(0, 7);
    const month = cashMonths.find((group) => group.key === key);
    const isOutstanding = record.status !== "banked";
    if (month) {
      month.items.push(record);
      month.total += record.amount;
      if (isOutstanding) month.outstanding += record.amount;
    } else {
      cashMonths.push({
        key,
        label: new Date(`${key}-01T00:00:00`).toLocaleDateString("en-GB", {
          month: "long",
          year: "numeric",
        }),
        total: record.amount,
        outstanding: isOutstanding ? record.amount : 0,
        items: [record],
      });
    }
  }

  const sortedExpenses = [...expenses].sort((a, b) => b.date.localeCompare(a.date));
  const expenseMonths: Array<{
    key: string;
    label: string;
    total: number;
    items: typeof expenses;
  }> = [];
  for (const expense of sortedExpenses) {
    const key = expense.date.slice(0, 7);
    const month = expenseMonths.find((group) => group.key === key);
    if (month) {
      month.items.push(expense);
      month.total += expense.amount;
    } else {
      expenseMonths.push({
        key,
        label: new Date(`${key}-01T00:00:00`).toLocaleDateString("en-GB", {
          month: "long",
          year: "numeric",
        }),
        total: expense.amount,
        items: [expense],
      });
    }
  }

  return (
    <DriverShell>
      <OpsHeading
        label="Company money"
        title="Money"
        description="Cash hand-ins, bank confirmations, and expenses against the company account."
        action={
          <div className="heading-actions">
            {canRecordCash && (
              <Button variant="outline" onClick={() => setCashOpen(true)}>
                <KeyRound />
                Record cash
              </Button>
            )}
            {canExpense && (
              <Button onClick={() => setExpenseOpen(true)}>
                <Plus />
                Record expense
              </Button>
            )}
          </div>
        }
      />

      {notice && (
        <Notice>
          <Check />
          {notice}
        </Notice>
      )}

      <div className="money-hero">
        <div className="money-hero-main">
          <span className="money-bank">
            <Building2 />
          </span>
          <div>
            <p className="eyebrow">Company account</p>
            <h2>
              {companyAccount.bank} {companyAccount.masked}
            </h2>
            <p>
              {companyAccount.name} · {companyAccount.settlement}
            </p>
          </div>
        </div>
        <div className="money-hero-stats">
          <div>
            <span>Pending settlement</span>
            <strong>{money(pending?.amount ?? 0)}</strong>{" "}
            <small>{pending?.reference ?? "No pending batch"}</small>
          </div>
          <div>
            <span>Cash not banked</span>
            <strong>{money(cash.outstanding)}</strong>{" "}
            <small>
              {unbanked.length
                ? `${unbanked.length} waiting${cash.overdue ? ` · ${money(cash.overdue)} overdue` : ""}`
                : "All cash banked"}
            </small>
          </div>
          <div>
            <span>Expenses recorded</span>
            <strong>{money(spend)}</strong> <small>{expenses.length} entries</small>
          </div>
        </div>
      </div>

      <Panel
        title="Cash ledger"
        subtitle="Driver hand-ins and accounting confirmations"
        action={
          <div className="heading-actions">
            {canRecordCash && (
              <Button size="sm" variant="outline" onClick={() => setCashOpen(true)}>
                <Plus />
                Record
              </Button>
            )}
            {canBank && (
              <Button
                size="sm"
                disabled={!unbanked.length}
                onClick={() => {
                  const result = bankAllCash();
                  setNotice(
                    result.count
                      ? `${money(result.total)} from ${result.count} record${result.count === 1 ? "" : "s"} banked to the company account.`
                      : "No cash is waiting to be banked.",
                  );
                }}
              >
                <Check />
                Bank all
              </Button>
            )}
          </div>
        }
      >
        <div className="recon-strip">
          <div>
            <span>Records</span>
            <strong>{cashRecords.length}</strong>
          </div>
          <div>
            <span>Written up</span>
            <strong>
              {money(cashRecords.reduce((total, record) => total + record.amount, 0))}
            </strong>
          </div>
          <div>
            <span>Banked</span>
            <strong className="in">{money(cash.banked)}</strong>
          </div>
          <div>
            <span>Outstanding</span>
            <strong className={cash.outstanding ? "warn" : undefined}>
              {money(cash.outstanding)}
            </strong>
          </div>
        </div>

        <div className="chunk-groups">
          {cashMonths.map((month) => (
            <section className="chunk-group" key={month.key}>
              <div className="chunk-head">
                <span>
                  <strong>{month.label}</strong>
                  <span className="group-count">
                    {month.items.length} record{month.items.length === 1 ? "" : "s"}
                  </span>
                </span>
                <small>
                  {money(month.total)} written · {money(month.outstanding)} outstanding
                </small>
              </div>
              <div className="cash-list">
                {month.items.map((record) => {
                  const driver = drivers.find((item) => item.id === record.driverId);
                  return (
                    <div className={`cash-row ${record.status}`} key={record.id}>
                      <span className={`cash-state ${record.status}`}>
                        {record.status === "overdue" || record.status === "disputed" ? (
                          <CircleAlert />
                        ) : (
                          <KeyRound />
                        )}
                      </span>
                      <span className="cash-copy">
                        <strong>{driver?.name ?? record.driverId}</strong>{" "}
                        <small>
                          {record.id} · {record.reference} · {formatDate(record.date)} · recorded by{" "}
                          {record.recordedBy}
                        </small>
                        {record.disputeNote && (
                          <small className="cash-dispute">Disputed · {record.disputeNote}</small>
                        )}
                        {record.confirmedBy && record.status === "banked" && (
                          <small className="cash-dispute">
                            Confirmed by {record.confirmedBy} ·{" "}
                            {formatDate(record.confirmedOn ?? record.date)}
                          </small>
                        )}
                        {record.photo && (
                          <AttachmentLink
                            value={record.photo}
                            name={record.photoName}
                            label="Cash proof"
                          />
                        )}
                      </span>
                      <span className="cash-amount">
                        <strong className="ledger-amount">{money(record.amount)}</strong>
                        {record.status === "banked" ? (
                          <small>Banked</small>
                        ) : record.status === "pending" ? (
                          <small>Awaiting banking</small>
                        ) : (
                          <Tag tone="danger">{record.status}</Tag>
                        )}
                      </span>
                      {record.status === "banked" ? (
                        <span className="cash-done">
                          <Check /> {record.confirmedBy ?? "accounting"}
                        </span>
                      ) : canBank ? (
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => {
                            markCashBanked(record.id);
                            setNotice(
                              `${money(record.amount)} from ${driver?.name ?? record.driverId} banked to the company account.`,
                            );
                          }}
                        >
                          {record.status === "disputed" ? "Confirm & bank" : "Mark banked"}
                        </Button>
                      ) : (
                        <Tag tone="warn">With accounting</Tag>
                      )}
                    </div>
                  );
                })}
              </div>
            </section>
          ))}
        </div>

        <div className="ledger-totals">
          <div>
            <span>Fares · yesterday</span>
            <strong>{money(fares.fare)}</strong> <small>{fares.count} trips</small>
          </div>
          <div>
            <span>Hire bookings</span>
            <strong>{money(bookingValue)}</strong> <small>{hires.length} bookings</small>
          </div>
          <div>
            <span>Disputed cash</span>
            <strong className={cash.disputed ? "out" : undefined}>
              {money(cash.disputed)}
            </strong>{" "}
            <small>{cash.disputed ? "Review in approvals" : "None"}</small>
          </div>
        </div>
      </Panel>

      <div className="payout-note">
        <ShieldCheck />
        <div>
          <strong>{DEMO_AS_OF_LABEL}</strong>
          <p>
            Cash and hire income are tracked to {companyAccount.bank} {companyAccount.masked}.
            Driver wallet payouts are out of scope in this build.
          </p>
        </div>
        <Tag tone="info">Company account only</Tag>
      </div>

      <div className="ops-grid two">
        <Panel title="Settlements" subtitle="Wallet fares and deposits into CBZ">
          <div className="settlement-list">
            {settlements.map((settlement) => (
              <div className="settlement-row" key={settlement.id}>
                <span>
                  <strong className="ledger-amount">{money(settlement.amount)}</strong>{" "}
                  <small>
                    {formatDate(settlement.date)} · {settlement.reference}
                  </small>
                </span>
                <span className="settlement-meta">
                  <Tag tone={settlement.status === "settled" ? "success" : "warn"}>
                    {settlement.status}
                  </Tag>
                  <small>{settlement.destination}</small>
                </span>
              </div>
            ))}
          </div>
        </Panel>

        <Panel title="Hire revenue" subtitle="Bookings with destination, days, and price">
          <div className="record-list">
            {hires.map((hire) => {
              const driver = drivers.find((item) => item.id === hire.driverId);
              return (
                <div className="record-row" key={hire.id}>
                  <span>
                    <strong>{hire.destination}</strong>{" "}
                    <small>
                      {hire.days} {hire.days === 1 ? "day" : "days"} ·{" "}
                      {driver?.name ?? "Unassigned"} · {formatDate(hire.startOn)}
                    </small>
                  </span>
                  <span className="record-fine">
                    <strong className="ledger-amount">{money(hire.price)}</strong>
                    <Tag tone={hire.status === "completed" ? "neutral" : "accent"}>
                      {hire.status}
                    </Tag>
                  </span>
                </div>
              );
            })}
          </div>
          {canDispatch && (
            <Button variant="ghost" size="sm" className="panel-button" asChild>
              <Link to="/dispatch">
                Assign a hire
                <ChevronRight />
              </Link>
            </Button>
          )}
        </Panel>
      </div>

      <Panel
        title="Expenses"
        subtitle="Running costs with proof references, grouped by month"
        action={
          canExpense ? (
            <Button size="sm" variant="outline" onClick={() => setExpenseOpen(true)}>
              <Plus />
              Add expense
            </Button>
          ) : (
            <Tag tone="neutral">Read only</Tag>
          )
        }
      >
        <div className="chunk-groups">
          {expenseMonths.map((month) => (
            <section className="chunk-group roomy" key={month.key}>
              <div className="chunk-head">
                <span>
                  <strong>{month.label}</strong>
                  <span className="group-count">{month.items.length}</span>
                </span>
                <small>{money(month.total)}</small>
              </div>
              <div className="expense-table">
                {month.items.map((expense) => {
                  const vehicle = vehicles.find((item) => item.id === expense.vehicleId);
                  return (
                    <div className="expense-row" key={expense.id}>
                      <span className="expense-date">{formatDate(expense.date)}</span>
                      <span className="expense-copy">
                        <strong>{expense.note}</strong>{" "}
                        <small>
                          {expense.id} · {vehicle?.plate ?? "Fleet-wide"} · {expense.paidFrom} ·
                          proof {expense.proof}
                        </small>
                        {expense.receipt && (
                          <AttachmentLink
                            value={expense.receipt}
                            name={expense.receiptName}
                            label="Receipt"
                          />
                        )}
                      </span>
                      <Tag tone="neutral">{expense.category}</Tag>
                      <strong className="expense-amount ledger-amount">
                        {money(expense.amount)}
                      </strong>
                      {canExpense && (
                        <Button
                          size="icon"
                          variant="ghost"
                          className="expense-del"
                          title="Delete expense"
                          aria-label={`Delete ${expense.note}`}
                          onClick={() =>
                            setExpensePending({
                              id: expense.id,
                              note: expense.note,
                              amount: expense.amount,
                            })
                          }
                        >
                          <Trash2 />
                        </Button>
                      )}
                    </div>
                  );
                })}
              </div>
            </section>
          ))}
        </div>
      </Panel>

      {cashOpen && (
        <CashDialog
          onClose={(saved) => {
            setCashOpen(false);
            if (saved) setNotice("Cash record saved and added to the audit trail.");
          }}
        />
      )}
      {expenseOpen && (
        <ExpenseDialog
          onClose={(saved) => {
            setExpenseOpen(false);
            if (saved) setNotice("Expense recorded with proof reference.");
          }}
        />
      )}
      {expensePending && (
        <ConfirmDialog
          title={`Delete ${expensePending.note}?`}
          description={`${expensePending.id} · ${money(expensePending.amount)} is removed from expenses and the totals. The audit trail keeps the removal line.`}
          confirmLabel="Delete expense"
          onConfirm={() => {
            deleteExpense(expensePending.id);
            setNotice(`${expensePending.note} deleted. Totals recalculated.`);
            setExpensePending(null);
          }}
          onClose={() => setExpensePending(null)}
        />
      )}
    </DriverShell>
  );
}
