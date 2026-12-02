export type JobStatus = "booked" | "in_bay" | "waiting_parts" | "done" | "collected";
export type PartOrderStatus = "requested" | "approved" | "ordered" | "received" | "cancelled";

export type JobPart = {
  id: string;
  orderId: string;
  description: string;
  quantity: number;
  unitCost: number;
};

export type JobCard = {
  id: string;
  vehicleId: string;
  driverId: string | null;
  faultId?: string;
  title: string;
  detail: string;
  garage: string;
  openedOn: string;
  status: JobStatus;
  estimate: number;
  labourCost: number;
  mechanic: string;
  parts: JobPart[];
  completedOn?: string;
  collectedOn?: string;
  invoice?: string;
  photo?: string;
  photoName?: string;
};

export type PartOrder = {
  id: string;
  jobId: string;
  vehicleId: string;
  supplierId: string;
  supplier: string;
  description: string;
  quantity: number;
  unitCost: number;
  status: PartOrderStatus;
  requestedOn: string;
  requestedBy: string;
  expectedOn?: string;
  receivedOn?: string;
  note?: string;
};

export const jobStatuses: JobStatus[] = ["booked", "in_bay", "waiting_parts", "done", "collected"];

export const jobStatusLabel: Record<JobStatus, string> = {
  booked: "Booked in",
  in_bay: "In the bay",
  waiting_parts: "Waiting parts",
  done: "Ready to collect",
  collected: "Collected",
};

export const jobStatusTone: Record<JobStatus, "info" | "warn" | "success" | "neutral"> = {
  booked: "info",
  in_bay: "warn",
  waiting_parts: "warn",
  done: "success",
  collected: "neutral",
};

export const partStatusLabel: Record<PartOrderStatus, string> = {
  requested: "Requested",
  approved: "Approved",
  ordered: "On order",
  received: "Received",
  cancelled: "Cancelled",
};

export const partStatusTone: Record<
  PartOrderStatus,
  "danger" | "warn" | "info" | "success" | "neutral"
> = {
  requested: "warn",
  approved: "info",
  ordered: "info",
  received: "success",
  cancelled: "neutral",
};

export function isJobActive(job: JobCard) {
  return job.status !== "collected";
}

export function isOrderOutstanding(order: PartOrder) {
  return order.status === "requested" || order.status === "approved" || order.status === "ordered";
}

export function jobPartsCost(job: JobCard) {
  return job.parts.reduce((total, part) => total + part.quantity * part.unitCost, 0);
}

export function jobTotal(job: JobCard) {
  return job.labourCost + jobPartsCost(job);
}

export function jobOutstandingParts(jobId: string, orders: PartOrder[]) {
  return orders.filter((order) => order.jobId === jobId && isOrderOutstanding(order));
}

export function jobForFault(jobs: JobCard[], faultId: string) {
  return jobs.find((job) => job.faultId === faultId && job.status !== "collected");
}

export function jobTotals(jobs: JobCard[], orders: PartOrder[]) {
  const active = jobs.filter(isJobActive);
  return {
    active: active.length,
    booked: active.filter((job) => job.status === "booked").length,
    inBay: active.filter((job) => job.status === "in_bay").length,
    waitingParts: active.filter((job) => job.status === "waiting_parts").length,
    ready: active.filter((job) => job.status === "done").length,
    collected: jobs.length - active.length,
    outstandingOrders: orders.filter(isOrderOutstanding).length,
    orderedValue: orders
      .filter(isOrderOutstanding)
      .reduce((total, order) => total + order.quantity * order.unitCost, 0),
    partsValue: jobs.reduce((total, job) => total + jobPartsCost(job), 0),
  };
}

export function nextJobId(jobs: JobCard[]) {
  const highest = jobs.reduce((max, job) => {
    const value = Number(job.id.replace(/\D/g, ""));
    return Number.isFinite(value) && value > max ? value : max;
  }, 500);
  return `JOB-${highest + 1}`;
}

export function nextOrderId(orders: PartOrder[]) {
  const highest = orders.reduce((max, order) => {
    const value = Number(order.id.replace(/\D/g, ""));
    return Number.isFinite(value) && value > max ? value : max;
  }, 299);
  return `PO-${highest + 1}`;
}

export const sampleJobCards: JobCard[] = [
  {
    id: "JOB-509",
    vehicleId: "VH-13",
    driverId: "DRV-13",
    title: "Wheel alignment and tyre rotation",
    detail: "Alignment checked after the new battery fitment. Rotation done front to rear.",
    garage: "Toyota Zimbabwe",
    openedOn: "2026-11-01",
    status: "done",
    estimate: 30,
    labourCost: 25,
    mechanic: "Joseph Mhaka",
    parts: [
      {
        id: "JPT-9",
        orderId: "PO-302",
        description: "Alignment shims",
        quantity: 1,
        unitCost: 18,
      },
      {
        id: "JPT-8",
        orderId: "PO-299",
        description: "Alignment consumables pack",
        quantity: 1,
        unitCost: 9,
      },
    ],
    completedOn: "2026-11-02",
    invoice: "INV-2303",
  },
  {
    id: "JOB-508",
    vehicleId: "VH-12",
    driverId: "DRV-12",
    faultId: "FLT-309",
    title: "Gearbox slipping on incline",
    detail:
      "Strip and inspect the gearbox, rebuild with a new kit, then road test on Chiremba Road.",
    garage: "Kaguvi Auto",
    openedOn: "2026-10-31",
    status: "in_bay",
    estimate: 650,
    labourCost: 180,
    mechanic: "Joseph Mhaka",
    parts: [],
  },
  {
    id: "JOB-507",
    vehicleId: "VH-10",
    driverId: "DRV-10",
    faultId: "FLT-311",
    title: "Front brake pads below 2 mm",
    detail: "Replace front pads and skim the discs. Vehicle booked for the morning slot.",
    garage: "Kaguvi Auto",
    openedOn: "2026-11-13",
    status: "booked",
    estimate: 85,
    labourCost: 40,
    mechanic: "Joseph Mhaka",
    parts: [],
  },
  {
    id: "JOB-506",
    vehicleId: "VH-11",
    driverId: "DRV-11",
    faultId: "FLT-310",
    title: "Aircon compressor noise",
    detail: "Compressor rattles above idle. Replacement unit requested from the parts supplier.",
    garage: "Mbare Motors",
    openedOn: "2026-11-06",
    status: "waiting_parts",
    estimate: 220,
    labourCost: 60,
    mechanic: "Joseph Mhaka",
    parts: [],
  },
  {
    id: "JOB-505",
    vehicleId: "VH-10",
    driverId: "DRV-10",
    faultId: "FLT-308",
    title: "Suspension bushes and alignment",
    detail: "Front bushes replaced and the alignment reset after the road test.",
    garage: "Kaguvi Auto",
    openedOn: "2026-09-12",
    status: "collected",
    estimate: 140,
    labourCost: 140,
    mechanic: "Joseph Mhaka",
    parts: [],
    completedOn: "2026-09-14",
    collectedOn: "2026-09-14",
    invoice: "INV-2214",
  },
  {
    id: "JOB-504",
    vehicleId: "VH-11",
    driverId: "DRV-11",
    title: "Clutch judder under load",
    detail: "Clutch kit replaced and the release bearing renewed.",
    garage: "Mbare Motors",
    openedOn: "2026-09-29",
    status: "collected",
    estimate: 310,
    labourCost: 100,
    mechanic: "Joseph Mhaka",
    parts: [
      {
        id: "JPT-4",
        orderId: "PO-301",
        description: "Clutch kit · Exedy",
        quantity: 1,
        unitCost: 210,
      },
    ],
    completedOn: "2026-10-02",
    collectedOn: "2026-10-02",
    invoice: "INV-2298",
  },
];

export const samplePartOrders: PartOrder[] = [
  {
    id: "PO-304",
    jobId: "JOB-508",
    vehicleId: "VH-12",
    supplierId: "ACC-2264",
    supplier: "Zim Tyres & Parts",
    description: "Gearbox rebuild kit",
    quantity: 1,
    unitCost: 240,
    status: "ordered",
    requestedOn: "2026-11-05",
    requestedBy: "Joseph Mhaka",
    expectedOn: "2026-11-15",
    note: "Supplier confirmed dispatch for Friday.",
  },
  {
    id: "PO-303",
    jobId: "JOB-506",
    vehicleId: "VH-11",
    supplierId: "ACC-2264",
    supplier: "Zim Tyres & Parts",
    description: "Denso aircon compressor",
    quantity: 1,
    unitCost: 165,
    status: "requested",
    requestedOn: "2026-11-10",
    requestedBy: "Joseph Mhaka",
    expectedOn: "2026-11-17",
  },
  {
    id: "PO-302",
    jobId: "JOB-509",
    vehicleId: "VH-13",
    supplierId: "ACC-2264",
    supplier: "Zim Tyres & Parts",
    description: "Alignment shims",
    quantity: 1,
    unitCost: 18,
    status: "received",
    requestedOn: "2026-10-30",
    requestedBy: "Joseph Mhaka",
    receivedOn: "2026-11-02",
  },
  {
    id: "PO-301",
    jobId: "JOB-504",
    vehicleId: "VH-11",
    supplierId: "ACC-2264",
    supplier: "Zim Tyres & Parts",
    description: "Clutch kit · Exedy",
    quantity: 1,
    unitCost: 210,
    status: "received",
    requestedOn: "2026-09-28",
    requestedBy: "Joseph Mhaka",
    receivedOn: "2026-09-30",
  },
  {
    id: "PO-300",
    jobId: "JOB-507",
    vehicleId: "VH-10",
    supplierId: "ACC-2264",
    supplier: "Zim Tyres & Parts",
    description: "Brake pad set · grey import",
    quantity: 1,
    unitCost: 32,
    status: "cancelled",
    requestedOn: "2026-11-13",
    requestedBy: "Joseph Mhaka",
    note: "Cancelled — genuine pads sourced locally instead.",
  },
  {
    id: "PO-299",
    jobId: "JOB-509",
    vehicleId: "VH-13",
    supplierId: "ACC-2210",
    supplier: "TotalEnergies Mount Pleasant",
    description: "Alignment consumables pack",
    quantity: 1,
    unitCost: 9,
    status: "received",
    requestedOn: "2026-10-31",
    requestedBy: "Joseph Mhaka",
    receivedOn: "2026-11-01",
  },
];
