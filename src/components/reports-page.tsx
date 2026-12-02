import { useState } from "react";
import { CircleAlert, Download, FileSpreadsheet, Printer } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { DriverShell } from "@/components/driver-shell";
import { useDriverState } from "@/components/driver-state";
import { Choice, Field, Metric, Notice, OpsHeading, Panel, Tag } from "@/components/ops-ui";
import { can } from "@/lib/permissions";
import {
  buildReport,
  periodChoices,
  reportChoices,
  reportCsv,
  reportFileName,
  sampleTodayLabel,
  type PeriodId,
  type ReportId,
} from "@/lib/reports";

export function ReportsPage() {
  const {
    profile,
    vehicles,
    drivers,
    hires,
    expenses,
    cashRecords,
    documents,
    driverDocuments,
    incidents,
    leaveRequests,
    rosterShifts,
    sosAlerts,
    activeRole,
  } = useDriverState();
  const allowed = can(activeRole, "reports.view");
  const [reportId, setReportId] = useState<ReportId>("fleet");
  const [period, setPeriod] = useState<PeriodId>("month");
  const [vehicleId, setVehicleId] = useState("all");
  const [query, setQuery] = useState("");
  const [notice, setNotice] = useState("");

  const report = buildReport(
    reportId,
    { period, vehicleId: vehicleId === "all" ? null : vehicleId, query },
    {
      vehicles,
      drivers,
      hires,
      expenses,
      cashRecords,
      documents,
      driverDocuments,
      incidents,
      leaveRequests,
      rosterShifts,
      sosAlerts,
    },
  );

  function exportCsv() {
    if (!report.rowCount) {
      setNotice("Nothing to export for this report and period.");
      return;
    }
    const file = reportFileName(report, period);
    const blob = new Blob([`\uFEFF${reportCsv(report)}`], {
      type: "text/csv;charset=utf-8;",
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = file;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
    setNotice(`${report.rowCount} rows exported to ${file}.`);
  }

  return (
    <DriverShell>
      <div className="report-page">
        <OpsHeading
          label="Reporting"
          title="Reports"
          description="Seven reports from live fleet records, ready to export or print."
        />

        {!allowed && (
          <Notice tone="warn">
            <CircleAlert />
            Reports are available to the owner, admin, manager, accounting, and sales accounts.
          </Notice>
        )}

        {notice && (
          <Notice>
            <FileSpreadsheet />
            {notice}
          </Notice>
        )}

        {allowed && (
          <>
            <Panel
              title="Report builder"
              subtitle="Choose a report, period, and vehicle. Search filters rows without changing the totals."
              className="report-filters"
            >
              <div className="report-filter-grid">
                <Field label="Report">
                  <Choice
                    label="Report"
                    value={reportId}
                    onChange={(value) => setReportId(value as ReportId)}
                    options={reportChoices}
                  />
                </Field>
                <Field label="Period">
                  <Choice
                    label="Period"
                    value={period}
                    onChange={(value) => setPeriod(value as PeriodId)}
                    options={periodChoices}
                  />
                </Field>
                <Field label="Vehicle scope">
                  <Choice
                    label="Vehicle scope"
                    value={vehicleId}
                    onChange={setVehicleId}
                    options={[
                      { value: "all", label: "Whole fleet" },
                      ...vehicles.map((vehicle) => ({
                        value: vehicle.id,
                        label: `${vehicle.plate} · ${vehicle.colour}`,
                      })),
                    ]}
                  />
                </Field>
                <Field label="Find in report">
                  <Input
                    value={query}
                    placeholder="Client, plate, driver, reference…"
                    onChange={(event) => setQuery(event.target.value)}
                  />
                </Field>
              </div>
            </Panel>

            <div className="report-print-head">
              <span>{profile.name} · fleet operations</span>
              <strong>{report.title}</strong>{" "}
              <small>
                {report.periodLabel} · {report.scopeLabel} · generated {sampleTodayLabel()}
              </small>
            </div>

            <div className="metric-grid">
              {report.metrics.map((metric) => (
                <Metric
                  key={metric.label}
                  label={metric.label}
                  value={metric.value}
                  caption={metric.caption}
                />
              ))}
            </div>

            <Panel
              title={report.title}
              subtitle={`${report.periodLabel} · ${report.scopeLabel} · as of ${sampleTodayLabel()}`}
              action={
                <div className="report-actions">
                  <Tag tone="neutral">
                    {report.rowCount} {report.rowCount === 1 ? "row" : "rows"}
                  </Tag>
                  <Button size="sm" variant="outline" onClick={exportCsv}>
                    <Download />
                    Export CSV
                  </Button>
                  <Button size="sm" onClick={() => window.print()}>
                    <Printer />
                    Print / PDF
                  </Button>
                </div>
              }
              className="report-panel"
            >
              {report.groups.length ? (
                <div className="report-scroll">
                  <table className="report-table">
                    <thead>
                      <tr>
                        {report.columns.map((column) => (
                          <th
                            key={column.key}
                            className={column.align === "right" ? "report-right" : undefined}
                            scope="col"
                          >
                            {column.label}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    {report.groups.map((group) => (
                      <tbody key={group.key}>
                        <tr className="report-group-row">
                          <th colSpan={report.columns.length} scope="rowgroup">
                            <span>{group.label}</span>
                            <small className="group-count">{group.rows.length}</small>
                          </th>
                        </tr>
                        {group.rows.map((row, index) => (
                          <tr key={`${group.key}-${index}`}>
                            {report.columns.map((column) => (
                              <td
                                key={column.key}
                                className={column.align === "right" ? "report-right" : undefined}
                              >
                                {row[column.key] ?? ""}
                              </td>
                            ))}
                          </tr>
                        ))}
                      </tbody>
                    ))}
                  </table>
                </div>
              ) : (
                <p className="muted-copy">{report.empty}</p>
              )}
            </Panel>
          </>
        )}
      </div>
    </DriverShell>
  );
}
