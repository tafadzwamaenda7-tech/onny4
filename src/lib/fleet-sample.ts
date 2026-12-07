import { ownerAccount } from "@/lib/driver-sample";

export const SAMPLE_TODAY = "2026-11-13";

const SAMPLE_DATE_LABEL = new Date(`${SAMPLE_TODAY}T00:00:00`).toLocaleDateString("en-GB", {
  day: "numeric",
  month: "short",
  year: "numeric",
});

export const DEMO_AS_OF_LABEL = `Demo data · as of ${SAMPLE_DATE_LABEL}`;
export { SAMPLE_DATE_LABEL };

export function daysUntil(iso: string) {
  return Math.round(
    (Date.parse(`${iso}T00:00:00`) - Date.parse(`${SAMPLE_TODAY}T00:00:00`)) / 86_400_000,
  );
}

/** Add days to an ISO date without letting the browser's timezone shift the result. */
export function addDays(iso: string, days: number) {
  return new Date(Date.parse(`${iso}T00:00:00Z`) + days * 86_400_000).toISOString().slice(0, 10);
}

export function money(value: number) {
  return `$${value.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

export type DocumentKind = "Fitness certificate" | "Vehicle licence" | "Route permit" | "Insurance";

export type Tracker = {
  id: string;
  provider: string;
  active: boolean;
  lastPing: string;
  expiresOn: string;
  autoRecharge: boolean;
  monthlyUsd: number;
};

export type Vehicle = {
  id: string;
  plate: string;
  year: number;
  colour: string;
  seats: number;
  driverId: string | null;
  odometer: number;
  status: "active" | "workshop" | "idle";
  acquiredOn: string;
  tracker: Tracker;
  service: {
    lastOn: string;
    lastOdometer: number;
    intervalKm: number;
    garage: string;
    cost: number;
  };
};

// Plates come from the owner's fleet list; the rest are sample vehicle records.
export const sampleVehicles: Vehicle[] = [
  {
    id: "VH-10",
    plate: "AGZ 2073",
    year: 2022,
    colour: "Pearl white",
    seats: 4,
    driverId: "DRV-10",
    odometer: 142_380,
    status: "active",
    acquiredOn: "2024-03-18",
    tracker: {
      id: "TRK-9010",
      provider: "EcoTrack",
      active: true,
      lastPing: "Today, 08:41",
      expiresOn: "2026-11-18",
      autoRecharge: true,
      monthlyUsd: 12,
    },
    service: {
      lastOn: "2026-09-02",
      lastOdometer: 138_900,
      intervalKm: 5_000,
      garage: "Kaguvi Auto",
      cost: 65,
    },
  },
  {
    id: "VH-11",
    plate: "AGL 4524",
    year: 2021,
    colour: "Silver",
    seats: 4,
    driverId: "DRV-11",
    odometer: 100_950,
    status: "active",
    acquiredOn: "2023-11-02",
    tracker: {
      id: "TRK-9011",
      provider: "EcoTrack",
      active: false,
      lastPing: "9 Nov, 18:12",
      expiresOn: "2026-11-09",
      autoRecharge: false,
      monthlyUsd: 12,
    },
    service: {
      lastOn: "2026-10-12",
      lastOdometer: 96_400,
      intervalKm: 5_000,
      garage: "Mbare Motors",
      cost: 58,
    },
  },
  {
    id: "VH-12",
    plate: "AHA 0917",
    year: 2019,
    colour: "White",
    seats: 4,
    driverId: "DRV-12",
    odometer: 214_800,
    status: "workshop",
    acquiredOn: "2022-08-09",
    tracker: {
      id: "TRK-9012",
      provider: "EcoTrack",
      active: true,
      lastPing: "Today, 06:02",
      expiresOn: "2026-11-24",
      autoRecharge: true,
      monthlyUsd: 12,
    },
    service: {
      lastOn: "2026-07-18",
      lastOdometer: 210_300,
      intervalKm: 5_000,
      garage: "Kaguvi Auto",
      cost: 72,
    },
  },
  {
    id: "VH-13",
    plate: "AHA 0916",
    year: 2023,
    colour: "Pearl white",
    seats: 4,
    driverId: "DRV-13",
    odometer: 43_200,
    status: "idle",
    acquiredOn: "2026-05-06",
    tracker: {
      id: "TRK-9013",
      provider: "EcoTrack",
      active: true,
      lastPing: "Today, 07:55",
      expiresOn: "2026-12-02",
      autoRecharge: true,
      monthlyUsd: 12,
    },
    service: {
      lastOn: "2026-11-01",
      lastOdometer: 42_100,
      intervalKm: 5_000,
      garage: "Toyota Zimbabwe",
      cost: 110,
    },
  },
  {
    id: "VH-14",
    plate: "AGZ 3969",
    year: 2020,
    colour: "Blue",
    seats: 4,
    driverId: "DRV-14",
    odometer: 88_000,
    status: "idle",
    acquiredOn: "2025-06-14",
    tracker: {
      id: "TRK-9014",
      provider: "EcoTrack",
      active: true,
      lastPing: "Today, 07:38",
      expiresOn: "2026-11-16",
      autoRecharge: true,
      monthlyUsd: 12,
    },
    service: {
      lastOn: "2026-08-21",
      lastOdometer: 83_200,
      intervalKm: 5_000,
      garage: "Mbare Motors",
      cost: 62,
    },
  },
  {
    id: "VH-15",
    plate: "AGL 8076",
    year: 2021,
    colour: "Graphite",
    seats: 4,
    driverId: "DRV-15",
    odometer: 121_400,
    status: "idle",
    acquiredOn: "2024-10-03",
    tracker: {
      id: "TRK-9015",
      provider: "EcoTrack",
      active: true,
      lastPing: "Today, 07:44",
      expiresOn: "2026-12-15",
      autoRecharge: true,
      monthlyUsd: 12,
    },
    service: {
      lastOn: "2026-10-28",
      lastOdometer: 119_900,
      intervalKm: 5_000,
      garage: "Kaguvi Auto",
      cost: 70,
    },
  },
  {
    id: "VH-16",
    plate: "AHA 3279",
    year: 2022,
    colour: "Red",
    seats: 4,
    driverId: "DRV-16",
    odometer: 76_500,
    status: "idle",
    acquiredOn: "2025-01-22",
    tracker: {
      id: "TRK-9016",
      provider: "EcoTrack",
      active: true,
      lastPing: "Today, 07:20",
      expiresOn: "2027-01-05",
      autoRecharge: true,
      monthlyUsd: 12,
    },
    service: {
      lastOn: "2026-09-30",
      lastOdometer: 73_800,
      intervalKm: 5_000,
      garage: "Toyota Zimbabwe",
      cost: 95,
    },
  },
  {
    id: "VH-17",
    plate: "AHA 3278",
    year: 2018,
    colour: "White",
    seats: 4,
    driverId: "DRV-17",
    odometer: 155_900,
    status: "idle",
    acquiredOn: "2023-04-11",
    tracker: {
      id: "TRK-9017",
      provider: "EcoTrack",
      active: true,
      lastPing: "Today, 07:31",
      expiresOn: "2026-11-22",
      autoRecharge: true,
      monthlyUsd: 12,
    },
    service: {
      lastOn: "2026-06-15",
      lastOdometer: 151_000,
      intervalKm: 5_000,
      garage: "Mbare Motors",
      cost: 68,
    },
  },
  {
    id: "VH-18",
    plate: "AGZ 8041",
    year: 2023,
    colour: "Silver",
    seats: 4,
    driverId: "DRV-18",
    odometer: 64_200,
    status: "idle",
    acquiredOn: "2025-11-19",
    tracker: {
      id: "TRK-9018",
      provider: "EcoTrack",
      active: true,
      lastPing: "Today, 07:16",
      expiresOn: "2027-02-01",
      autoRecharge: true,
      monthlyUsd: 12,
    },
    service: {
      lastOn: "2026-10-05",
      lastOdometer: 61_000,
      intervalKm: 5_000,
      garage: "Toyota Zimbabwe",
      cost: 90,
    },
  },
  {
    id: "VH-19",
    plate: "AHE 2155",
    year: 2020,
    colour: "Black",
    seats: 4,
    driverId: "DRV-19",
    odometer: 189_300,
    status: "idle",
    acquiredOn: "2023-02-08",
    tracker: {
      id: "TRK-9019",
      provider: "EcoTrack",
      active: true,
      lastPing: "Today, 06:58",
      expiresOn: "2026-11-28",
      autoRecharge: false,
      monthlyUsd: 12,
    },
    service: {
      lastOn: "2026-05-27",
      lastOdometer: 184_500,
      intervalKm: 5_000,
      garage: "Kaguvi Auto",
      cost: 74,
    },
  },
];

export type ComplianceDocument = {
  id: string;
  vehicleId: string;
  kind: DocumentKind;
  reference: string;
  issuer: string;
  expiresOn: string;
  photo?: string;
};

function isoFromSampleToday(offsetDays: number) {
  return new Date(Date.parse(`${SAMPLE_TODAY}T00:00:00Z`) + offsetDays * 86_400_000)
    .toISOString()
    .slice(0, 10);
}

const documentSchedule: {
  kind: DocumentKind;
  prefix: string;
  issuer: string;
  days: number[];
}[] = [
  {
    kind: "Fitness certificate",
    prefix: "FIT",
    issuer: "VID Zimbabwe",
    days: [14, 31, -2, 60, 25, 90, 5, 120, 45, 200],
  },
  {
    kind: "Vehicle licence",
    prefix: "ZIN",
    issuer: "ZINARA",
    days: [22, -3, 75, 120, 150, 40, 20, 180, 8, 260],
  },
  {
    kind: "Route permit",
    prefix: "HCC-RP",
    issuer: "Harare City Council",
    days: [80, 120, 150, 90, 300, 60, -5, 180, 100, 250],
  },
  {
    kind: "Insurance",
    prefix: "OM",
    issuer: "Old Mutual",
    days: [17, 48, 3, 75, 30, 200, 90, 15, 260, 120],
  },
];

export const sampleDocuments: ComplianceDocument[] = sampleVehicles.flatMap(
  (vehicle, vehicleIndex) =>
    documentSchedule.map((schedule, kindIndex) => ({
      id: `DOC-${201 + vehicleIndex * 4 + kindIndex}`,
      vehicleId: vehicle.id,
      kind: schedule.kind,
      reference: `${schedule.prefix}-${88000 + vehicleIndex * 137 + kindIndex * 13}`,
      issuer: schedule.issuer,
      expiresOn: isoFromSampleToday(schedule.days[vehicleIndex] ?? 30),
    })),
);

export type DriverDocumentKind =
  | "Driver licence"
  | "Medical certificate"
  | "Police clearance"
  | "Defensive driving"
  | "National ID";

export type DriverDocument = {
  id: string;
  driverId: string;
  kind: DriverDocumentKind;
  reference: string;
  issuer: string;
  expiresOn: string;
  photo?: string;
};

const sampleDriverIds = [
  "DRV-10",
  "DRV-11",
  "DRV-12",
  "DRV-13",
  "DRV-14",
  "DRV-15",
  "DRV-16",
  "DRV-17",
  "DRV-18",
  "DRV-19",
];

const driverDocumentSchedule: {
  kind: DriverDocumentKind;
  prefix: string;
  issuer: string;
  days: number[];
}[] = [
  {
    kind: "Driver licence",
    prefix: "DL",
    issuer: "VID Zimbabwe",
    days: [45, 120, 12, 30, 210, 6, 90, -4, 150, 60],
  },
  {
    kind: "Medical certificate",
    prefix: "MED",
    issuer: "City Health",
    days: [90, 5, 60, 180, 25, 40, -6, 75, 120, 10],
  },
];

export const sampleDriverDocuments: DriverDocument[] = sampleDriverIds.flatMap(
  (driverId, driverIndex) =>
    driverDocumentSchedule.map((schedule, kindIndex) => ({
      id: `DDOC-${301 + driverIndex * 2 + kindIndex}`,
      driverId,
      kind: schedule.kind,
      reference: `${schedule.prefix}-${74000 + driverIndex * 211 + kindIndex * 19}`,
      issuer: schedule.issuer,
      expiresOn: isoFromSampleToday(schedule.days[driverIndex] ?? 30),
    })),
);

export type Fault = {
  id: string;
  vehicleId: string;
  title: string;
  severity: "low" | "medium" | "high";
  reportedOn: string;
  status: "open" | "in garage" | "fixed";
  estimate: number;
  cost?: number;
  garage?: string;
  note?: string;
  photo?: string;
};

export const sampleFaults: Fault[] = [
  {
    id: "FLT-311",
    vehicleId: "VH-10",
    title: "Front brake pads below 2 mm",
    severity: "high",
    reportedOn: "2026-11-10",
    status: "open",
    estimate: 85,
    note: "Flagged at the morning safety check.",
  },
  {
    id: "FLT-310",
    vehicleId: "VH-11",
    title: "Aircon compressor noise",
    severity: "medium",
    reportedOn: "2026-11-06",
    status: "open",
    estimate: 220,
  },
  {
    id: "FLT-309",
    vehicleId: "VH-12",
    title: "Gearbox slipping on incline",
    severity: "high",
    reportedOn: "2026-10-31",
    status: "in garage",
    estimate: 650,
    garage: "Kaguvi Auto",
    note: "Vehicle withdrawn from service.",
  },
  {
    id: "FLT-308",
    vehicleId: "VH-10",
    title: "Suspension bushes worn",
    severity: "medium",
    reportedOn: "2026-09-10",
    status: "fixed",
    estimate: 140,
    cost: 140,
    garage: "Kaguvi Auto",
  },
  {
    id: "FLT-307",
    vehicleId: "VH-11",
    title: "Clutch judder",
    severity: "medium",
    reportedOn: "2026-09-28",
    status: "fixed",
    estimate: 310,
    cost: 310,
    garage: "Mbare Motors",
  },
];

export type GarageVisit = {
  id: string;
  vehicleId: string;
  garage: string;
  date: string;
  work: string;
  cost: number;
  invoice: string;
  odometer: number;
  photo?: string;
  photoName?: string;
};

export const sampleGarageVisits: GarageVisit[] = [
  {
    id: "GAR-543",
    vehicleId: "VH-12",
    garage: "Kaguvi Auto",
    date: "2026-11-04",
    work: "Gearbox inspection and road test",
    cost: 45,
    invoice: "INV-2301",
    odometer: 214_700,
  },
  {
    id: "GAR-542",
    vehicleId: "VH-11",
    garage: "Mbare Motors",
    date: "2026-10-02",
    work: "Clutch replacement",
    cost: 310,
    invoice: "INV-2298",
    odometer: 95_800,
  },
  {
    id: "GAR-541",
    vehicleId: "VH-10",
    garage: "Kaguvi Auto",
    date: "2026-09-14",
    work: "Suspension bushes and alignment",
    cost: 140,
    invoice: "INV-2214",
    odometer: 138_600,
  },
  {
    id: "GAR-540",
    vehicleId: "VH-10",
    garage: "Kaguvi Auto",
    date: "2026-09-02",
    work: "Scheduled 5,000 km service",
    cost: 65,
    invoice: "INV-2201",
    odometer: 138_900,
  },
];

export type VehicleAsset = {
  id: string;
  vehicleId: string;
  kind: "Tyres" | "Battery" | "Parts";
  description: string;
  fittedOn: string;
  cost: number;
  supplier: string;
  detail: string;
  receipt?: string;
  receiptName?: string;
};

export const sampleAssets: VehicleAsset[] = [
  {
    id: "AST-94",
    vehicleId: "VH-10",
    kind: "Tyres",
    description: "4 × Dunlop 175/65 R14",
    fittedOn: "2026-06-12",
    cost: 260,
    supplier: "Tyre City",
    detail: "6.5 mm tread · rotated 2 Nov",
  },
  {
    id: "AST-93",
    vehicleId: "VH-11",
    kind: "Tyres",
    description: "2 × Bridgestone 175/65 R15",
    fittedOn: "2026-08-03",
    cost: 150,
    supplier: "Tyre City",
    detail: "7.0 mm tread · rear axle",
  },
  {
    id: "AST-92",
    vehicleId: "VH-11",
    kind: "Battery",
    description: "Willard 12V 45Ah",
    fittedOn: "2026-03-11",
    cost: 95,
    supplier: "Battery Centre",
    detail: "24-month warranty",
  },
  {
    id: "AST-91",
    vehicleId: "VH-12",
    kind: "Tyres",
    description: "4 × Triangle 195/65 R15",
    fittedOn: "2025-11-20",
    cost: 220,
    supplier: "Tyre City",
    detail: "5.2 mm tread · due for replacement",
  },
  {
    id: "AST-90",
    vehicleId: "VH-13",
    kind: "Battery",
    description: "Willard 12V 55Ah",
    fittedOn: "2026-11-01",
    cost: 110,
    supplier: "Toyota Zimbabwe",
    detail: "Fitted at delivery",
  },
];

export type FuelLog = {
  id: string;
  vehicleId: string;
  date: string;
  odometer: number;
  litres: number;
  cost: number;
  station: string;
  receipt?: string;
  receiptName?: string;
};

export const sampleFuelLogs: FuelLog[] = [
  {
    id: "FUL-408",
    vehicleId: "VH-10",
    date: "2026-11-12",
    odometer: 142_150,
    litres: 38,
    cost: 42,
    station: "Shell Borrowdale",
  },
  {
    id: "FUL-407",
    vehicleId: "VH-11",
    date: "2026-11-11",
    odometer: 100_720,
    litres: 33,
    cost: 36,
    station: "Total Mount Pleasant",
  },
  {
    id: "FUL-406",
    vehicleId: "VH-13",
    date: "2026-11-09",
    odometer: 76_940,
    litres: 30,
    cost: 33,
    station: "Engen Samora Machel",
  },
  {
    id: "FUL-405",
    vehicleId: "VH-10",
    date: "2026-11-05",
    odometer: 141_480,
    litres: 41,
    cost: 45,
    station: "Shell Borrowdale",
  },
];

export type ArrestRecord = {
  id: string;
  vehicleId: string;
  driverId: string;
  authority: "ZRP" | "Harare City Council";
  date: string;
  offence: string;
  fine: number;
  status: "paid" | "outstanding";
  approval: "pending" | "approved" | "declined";
  decidedBy?: string;
  reference: string;
  photo?: string;
};

export const sampleArrests: ArrestRecord[] = [
  {
    id: "ARR-14",
    vehicleId: "VH-11",
    driverId: "DRV-11",
    authority: "ZRP",
    date: "2026-11-12",
    offence: "Speeding on Samora Machel Avenue",
    fine: 40,
    status: "outstanding",
    approval: "pending",
    reference: "ZRP-88077",
  },
  {
    id: "ARR-13",
    vehicleId: "VH-11",
    driverId: "DRV-11",
    authority: "Harare City Council",
    date: "2026-10-28",
    offence: "Picking up passengers at an undesignated point",
    fine: 30,
    status: "outstanding",
    approval: "approved",
    reference: "HCC-11402",
  },
  {
    id: "ARR-12",
    vehicleId: "VH-12",
    driverId: "DRV-12",
    authority: "ZRP",
    date: "2026-09-19",
    offence: "Faulty number-plate light",
    fine: 20,
    status: "paid",
    approval: "approved",
    reference: "ZRP-77213",
  },
  {
    id: "ARR-11",
    vehicleId: "VH-10",
    driverId: "DRV-10",
    authority: "Harare City Council",
    date: "2026-07-04",
    offence: "Obstructing a loading zone",
    fine: 15,
    status: "paid",
    approval: "approved",
    reference: "HCC-10991",
  },
];

export type Hire = {
  id: string;
  vehicleId: string | null;
  driverId: string | null;
  client: string;
  clientId?: string;
  destination: string;
  days: number;
  startOn: string;
  price: number;
  status: "completed" | "active" | "upcoming" | "cancelled";
  notes?: string;
};

export const sampleHires: Hire[] = [
  {
    id: "HIR-34",
    vehicleId: "VH-10",
    driverId: "DRV-10",
    client: "Delta Beverages",
    clientId: "ACC-5518",
    destination: "Bulawayo",
    days: 2,
    startOn: "2026-11-15",
    price: 380,
    status: "upcoming",
  },
  {
    id: "HIR-33",
    vehicleId: "VH-13",
    driverId: null,
    client: "Kariba Retreat",
    clientId: "ACC-5520",
    destination: "Kariba",
    days: 4,
    startOn: "2026-11-20",
    price: 600,
    status: "upcoming",
  },
  {
    id: "HIR-32",
    vehicleId: "VH-11",
    driverId: "DRV-11",
    client: "Nyanga Weekend",
    destination: "Nyanga",
    days: 2,
    startOn: "2026-11-02",
    price: 320,
    status: "completed",
  },
  {
    id: "HIR-31",
    vehicleId: "VH-10",
    driverId: "DRV-10",
    client: "Mhofu Weddings",
    destination: "Victoria Falls",
    days: 3,
    startOn: "2026-10-21",
    price: 450,
    status: "completed",
  },
];

export type ExpenseCategory =
  "Fuel" | "Maintenance" | "Tyres" | "Compliance" | "Tracker" | "Fines" | "Hire costs" | "Other";

export type Expense = {
  id: string;
  date: string;
  vehicleId: string | null;
  category: ExpenseCategory;
  note: string;
  amount: number;
  paidFrom: "Company" | "EcoCash" | "Driver float";
  proof: string;
  receipt?: string;
  receiptName?: string;
};

export const sampleExpenses: Expense[] = [
  {
    id: "EXP-227",
    date: "2026-11-12",
    vehicleId: "VH-10",
    category: "Fuel",
    note: "Shell Borrowdale · 38 L",
    amount: 42,
    paidFrom: "Company",
    proof: "P-8841",
  },
  {
    id: "EXP-226",
    date: "2026-11-11",
    vehicleId: "VH-11",
    category: "Fuel",
    note: "Total Mount Pleasant · 33 L",
    amount: 36,
    paidFrom: "EcoCash",
    proof: "P-8830",
  },
  {
    id: "EXP-225",
    date: "2026-11-10",
    vehicleId: "VH-12",
    category: "Tracker",
    note: "Tracker recharge · expired 9 Nov",
    amount: 12,
    paidFrom: "EcoCash",
    proof: "EC-55120",
  },
  {
    id: "EXP-224",
    date: "2026-11-08",
    vehicleId: "VH-12",
    category: "Maintenance",
    note: "Tow to Kaguvi Auto",
    amount: 60,
    paidFrom: "Company",
    proof: "P-8791",
  },
  {
    id: "EXP-223",
    date: "2026-11-07",
    vehicleId: "VH-10",
    category: "Compliance",
    note: "City parking permit",
    amount: 20,
    paidFrom: "Company",
    proof: "P-8770",
  },
  {
    id: "EXP-222",
    date: "2026-11-05",
    vehicleId: "VH-11",
    category: "Fines",
    note: "Council fine HCC-11402",
    amount: 30,
    paidFrom: "Company",
    proof: "HCC-11402",
  },
  {
    id: "EXP-221",
    date: "2026-11-04",
    vehicleId: "VH-12",
    category: "Maintenance",
    note: "Gearbox inspection",
    amount: 45,
    paidFrom: "Company",
    proof: "INV-2301",
  },
  {
    id: "EXP-220",
    date: "2026-11-02",
    vehicleId: "VH-13",
    category: "Tyres",
    note: "Wheel alignment after delivery",
    amount: 25,
    paidFrom: "Company",
    proof: "P-8702",
  },
];

export type CashRecord = {
  id: string;
  driverId: string;
  date: string;
  amount: number;
  source: "Cash fares" | "Hire deposit";
  status: "pending" | "banked" | "overdue" | "disputed";
  reference: string;
  recordedBy: string;
  photo?: string;
  photoName?: string;
  confirmedBy?: string;
  confirmedOn?: string;
  disputeNote?: string;
  /** Set when the policy requires a second, signed approval for this amount. */
  tier2Required?: boolean;
  firstApprovedBy?: string;
  firstApprovedOn?: string;
  secondApprovedBy?: string;
  secondApprovedOn?: string;
  /** Typed signature captured with the Tier-2 decision. */
  signature?: string;
};

export const sampleCash: CashRecord[] = [
  {
    id: "CASH-88",
    driverId: "DRV-10",
    date: "2026-11-13",
    amount: 64.5,
    source: "Cash fares",
    status: "pending",
    reference: "Cash fares · 13 Nov",
    recordedBy: "Driver · 06:10",
    tier2Required: true,
    firstApprovedBy: "Nyasha Dube",
    firstApprovedOn: "2026-11-13",
  },
  {
    id: "CASH-87",
    driverId: "DRV-11",
    date: "2026-11-13",
    amount: 38,
    source: "Cash fares",
    status: "banked",
    reference: "Settled to company · CBZ",
    recordedBy: "Driver · 06:05",
  },
  {
    id: "CASH-86",
    driverId: "DRV-12",
    date: "2026-11-11",
    amount: 22,
    source: "Cash fares",
    status: "overdue",
    reference: "Cash fares · 11 Nov",
    recordedBy: "Driver · 18:40",
  },
  {
    id: "CASH-85",
    driverId: "DRV-10",
    date: "2026-11-12",
    amount: 71,
    source: "Cash fares",
    status: "banked",
    reference: "Settled to company · CBZ",
    recordedBy: "Driver · 19:02",
  },
  {
    id: "CASH-84",
    driverId: "DRV-11",
    date: "2026-11-12",
    amount: 44,
    source: "Cash fares",
    status: "banked",
    reference: "Settled to company · CBZ",
    recordedBy: "Driver · 18:35",
  },
  {
    id: "CASH-83",
    driverId: "DRV-10",
    date: "2026-11-10",
    amount: 55,
    source: "Cash fares",
    status: "banked",
    reference: "Settled to company · CBZ",
    recordedBy: "Driver · 19:10",
  },
];

export type Assignment = {
  id: string;
  driverId: string;
  vehicleId: string;
  kind: "Street shift" | "Hire";
  destination: string;
  days: number;
  fare: number;
  status: "active" | "assigned" | "completed";
  startedAt: string;
  hireId?: string;
  note?: string;
};

export const sampleAssignments: Assignment[] = [
  {
    id: "ASG-72",
    driverId: "DRV-11",
    vehicleId: "VH-11",
    kind: "Street shift",
    destination: "Avondale · street hailing",
    days: 1,
    fare: 0,
    status: "active",
    startedAt: "06:45",
    note: "Shift 06:30–16:00",
  },
  {
    id: "ASG-71",
    driverId: "DRV-10",
    vehicleId: "VH-10",
    kind: "Street shift",
    destination: "CBD · street hailing",
    days: 1,
    fare: 0,
    status: "active",
    startedAt: "06:30",
    note: "Shift 06:00–18:00",
  },
  {
    id: "ASG-73",
    driverId: "DRV-10",
    vehicleId: "VH-10",
    kind: "Hire",
    destination: "Bulawayo",
    days: 2,
    fare: 380,
    status: "assigned",
    startedAt: "15 Nov, 06:00",
    hireId: "HIR-34",
    note: "Delta Beverages · HIR-34",
  },
];

export type SobrietyTest = {
  reading: number;
  speech: "clear" | "slurred";
  balance: "steady" | "unsteady";
  eyes: "normal" | "nystagmus";
};

export const SOBRIETY_LIMIT = 0.02;

export const walkAroundItems = ["Lights & indicators", "Tyres & tread", "Brakes", "Documents"];

export function sobrietyVerdict(test: SobrietyTest): "pass" | "fail" {
  if (test.reading >= SOBRIETY_LIMIT) return "fail";
  if (test.speech !== "clear" || test.balance !== "steady" || test.eyes !== "normal") return "fail";
  return "pass";
}

export function sobrietyObservations(test: SobrietyTest) {
  const notes: string[] = [];
  if (test.speech === "slurred") notes.push("slurred speech");
  if (test.balance === "unsteady") notes.push("unsteady balance");
  if (test.eyes === "nystagmus") notes.push("eye nystagmus");
  return notes;
}

export type PreTripCheck = {
  id: string;
  driverId: string;
  vehicleId: string;
  date: string;
  time: string;
  sobriety: "pass" | "fail";
  result: "cleared" | "blocked";
  by: string;
  note?: string;
  reading?: number;
  walkAround?: string[];
  observations?: string[];
};

export const sampleChecks: PreTripCheck[] = [
  {
    id: "CHK-52",
    driverId: "DRV-10",
    vehicleId: "VH-10",
    date: "2026-11-13",
    time: "06:12",
    sobriety: "pass",
    result: "cleared",
    by: "Joseph Mhaka · Mechanic",
    note: "Front brake pads flagged · monitor",
    reading: 0,
    walkAround: [...walkAroundItems],
  },
  {
    id: "CHK-51",
    driverId: "DRV-11",
    vehicleId: "VH-11",
    date: "2026-11-13",
    time: "06:05",
    sobriety: "pass",
    result: "cleared",
    by: "Farai Chuma · Manager",
    reading: 0,
    walkAround: [...walkAroundItems],
  },
  {
    id: "CHK-50",
    driverId: "DRV-10",
    vehicleId: "VH-10",
    date: "2026-11-12",
    time: "06:10",
    sobriety: "pass",
    result: "cleared",
    by: "Farai Chuma · Manager",
    reading: 0,
    walkAround: [...walkAroundItems],
  },
  {
    id: "CHK-49",
    driverId: "DRV-12",
    vehicleId: "VH-12",
    date: "2026-11-10",
    time: "06:00",
    sobriety: "fail",
    result: "blocked",
    by: "Farai Chuma · Manager",
    note: "Breath test 0.02 · stood down for the day",
    reading: 0.02,
    walkAround: [...walkAroundItems],
    observations: ["unsteady balance"],
  },
];

export type StaffRole = "admin" | "manager" | "accounting" | "sales" | "support" | "mechanic";
export type AccountRole = "owner" | StaffRole | "driver";

export type StaffMember = {
  id: string;
  name: string;
  phone: string;
  role: StaffRole;
  status: "active" | "invited";
  lastActive: string;
  scopes: string[];
  photo?: string;
};

export const roleLabel: Record<StaffRole, string> = {
  admin: "Admin",
  manager: "Manager",
  accounting: "Accounting",
  sales: "Sales",
  support: "Support",
  mechanic: "Mechanic",
};

export const roleScopes: Record<StaffRole, string[]> = {
  admin: ["Every screen", "Team & roles", "Audit log"],
  manager: ["Dispatch", "Drivers", "Fleet", "Compliance"],
  accounting: ["Money", "Expenses", "Payouts"],
  sales: ["Hires", "Clients", "Invoices"],
  support: ["Inbox", "Drivers", "Bookings"],
  mechanic: ["Maintenance", "Vehicles", "Safety checks"],
};

export const accountRoleLabel: Record<AccountRole, string> = {
  owner: "Owner",
  ...roleLabel,
  driver: "Driver",
};

export const accountRoleScopes: Record<AccountRole, string[]> = {
  owner: ["Every screen", "Team & roles", "Audit log"],
  ...roleScopes,
  driver: ["My vehicle", "Pre-trip checks", "Cash record"],
};

export const accountRoles: AccountRole[] = [
  "owner",
  "admin",
  "manager",
  "accounting",
  "sales",
  "support",
  "mechanic",
  "driver",
];

export const sampleStaff: StaffMember[] = [
  {
    id: "STF-02",
    name: "Farai Chuma",
    phone: "+263 77 200 1180",
    role: "manager",
    status: "active",
    lastActive: "Today, 07:12",
    scopes: roleScopes.manager,
  },
  {
    id: "STF-03",
    name: "Nyasha Dube",
    phone: "+263 71 640 0093",
    role: "accounting",
    status: "active",
    lastActive: "Today, 07:40",
    scopes: roleScopes.accounting,
  },
  {
    id: "STF-04",
    name: "Tariro Mutasa",
    phone: "+263 78 221 5540",
    role: "sales",
    status: "active",
    lastActive: "Yesterday, 16:22",
    scopes: roleScopes.sales,
  },
  {
    id: "STF-06",
    name: "Rutendo Chuma",
    phone: "+263 71 770 2214",
    role: "support",
    status: "active",
    lastActive: "Today, 07:44",
    scopes: roleScopes.support,
  },
  {
    id: "STF-05",
    name: "Joseph Mhaka",
    phone: "+263 77 514 8821",
    role: "mechanic",
    status: "active",
    lastActive: "Today, 06:05",
    scopes: roleScopes.mechanic,
  },
  {
    id: "STF-07",
    name: "Kudzai Moyo",
    phone: "+263 77 902 3346",
    role: "admin",
    status: "active",
    lastActive: "Today, 08:05",
    scopes: roleScopes.admin,
  },
];

export type AuditEntry = {
  id: string;
  at: string;
  actor: string;
  role: string;
  action: string;
  target: string;
  proof: string;
};

export const sampleAudit: AuditEntry[] = [
  {
    id: "AUD-108",
    at: "Today, 07:42",
    actor: "Nyasha Dube",
    role: "Accounting",
    action: "Marked driver cash banked",
    target: "CASH-87 · $38.00",
    proof: "CBZ slip 5512",
  },
  {
    id: "AUD-107",
    at: "Today, 07:12",
    actor: "Farai Chuma",
    role: "Manager",
    action: "Cleared driver after pre-trip check",
    target: "CHK-51 · Casper",
    proof: "Sobriety pass",
  },
  {
    id: "AUD-106",
    at: "Today, 06:12",
    actor: "Joseph Mhaka",
    role: "Mechanic",
    action: "Logged a mechanical fault",
    target: "FLT-311 · VH-10 brake pads",
    proof: "Photo attached (sample)",
  },
  {
    id: "AUD-105",
    at: "Yesterday, 18:40",
    actor: "Mafukidze",
    role: "Driver",
    action: "Submitted a cash record",
    target: "CASH-86 · $22.00",
    proof: "Driver entry",
  },
  {
    id: "AUD-104",
    at: "Yesterday, 16:22",
    actor: "Tariro Mutasa",
    role: "Sales",
    action: "Logged a hire booking",
    target: "HIR-34 · Bulawayo",
    proof: "Deposit sample",
  },
  {
    id: "AUD-103",
    at: "10 Nov, 06:04",
    actor: "Farai Chuma",
    role: "Manager",
    action: "Blocked a driver",
    target: "CHK-49 · Mafukidze",
    proof: "Sobriety fail 0.02",
  },
];

export type BlacklistEntry = {
  id: string;
  name: string;
  phone: string;
  reason: string;
  addedOn: string;
  addedBy: string;
  incidents: number;
  status: "blacklisted" | "watchlist";
};

export const sampleBlacklist: BlacklistEntry[] = [
  {
    id: "BLK-02",
    name: "Blessing Kanyemba",
    phone: "+263 78 445 9901",
    reason: "Two unresolved cash shortages and unauthorised hire use.",
    addedOn: "2026-08-14",
    addedBy: "Farai Chuma · Manager",
    incidents: 3,
    status: "blacklisted",
  },
  {
    id: "BLK-01",
    name: "Tafara Nyandoro",
    phone: "+263 77 118 2020",
    reason: "Failed two sobriety checks in one month.",
    addedOn: "2026-09-02",
    addedBy: "Farai Chuma · Manager",
    incidents: 2,
    status: "blacklisted",
  },
];

export type Settlement = {
  id: string;
  date: string;
  amount: number;
  destination: string;
  status: "settled" | "pending";
  reference: string;
};

export const sampleSettlements: Settlement[] = [
  {
    id: "SET-15",
    date: "2026-11-13",
    amount: 102.5,
    destination: "CBZ •••• 4821 · Onny4 taxis",
    status: "pending",
    reference: "Cut-off 18:00",
  },
  {
    id: "SET-14",
    date: "2026-11-12",
    amount: 189.5,
    destination: "CBZ •••• 4821 · Onny4 taxis",
    status: "settled",
    reference: "Batch 5512",
  },
  {
    id: "SET-13",
    date: "2026-11-11",
    amount: 141.0,
    destination: "CBZ •••• 4821 · Onny4 taxis",
    status: "settled",
    reference: "Batch 5501",
  },
];

export const companyAccount = {
  bank: "CBZ Bank",
  masked: "•••• 4821",
  name: "Onny4 taxis (Pvt) Ltd",
  settlement: "Daily, 18:00 CAT",
} as const;

export type Shift = { driverId: string; days: string; start: string; end: string };

export const sampleShifts: Shift[] = [
  { driverId: "DRV-10", days: "Mon–Sat", start: "06:00", end: "18:00" },
  { driverId: "DRV-11", days: "Mon–Sat", start: "06:30", end: "16:00" },
  { driverId: "DRV-12", days: "Mon–Fri", start: "07:00", end: "17:00" },
  { driverId: "DRV-14", days: "Mon–Sat", start: "06:00", end: "16:00" },
  { driverId: "DRV-15", days: "Mon–Sat", start: "06:30", end: "18:00" },
  { driverId: "DRV-16", days: "Mon–Fri", start: "07:00", end: "17:00" },
  { driverId: "DRV-17", days: "Mon–Sat", start: "06:00", end: "16:00" },
  { driverId: "DRV-18", days: "Mon–Sat", start: "06:30", end: "18:00" },
  { driverId: "DRV-19", days: "Mon–Fri", start: "07:00", end: "17:00" },
];

export type VehicleLocation = {
  vehicleId: string;
  area: string;
  x: number;
  y: number;
  updated: string;
  speed: string;
};

export const sampleLocations: VehicleLocation[] = [
  { vehicleId: "VH-10", area: "Avondale", x: 326, y: 176, updated: "12 s ago", speed: "24 km/h" },
  { vehicleId: "VH-11", area: "Eastlea", x: 639, y: 320, updated: "31 s ago", speed: "Idle" },
  {
    vehicleId: "VH-12",
    area: "Kaguvi Auto, Graniteside",
    x: 560,
    y: 410,
    updated: "6 min ago",
    speed: "In workshop",
  },
  {
    vehicleId: "VH-13",
    area: "Onny4 taxis base, Borrowdale",
    x: 610,
    y: 70,
    updated: "1 min ago",
    speed: "Parked",
  },
  {
    vehicleId: "VH-14",
    area: "Onny4 taxis base, Borrowdale",
    x: 650,
    y: 108,
    updated: "2 min ago",
    speed: "Parked",
  },
  {
    vehicleId: "VH-15",
    area: "Mount Pleasant",
    x: 395,
    y: 74,
    updated: "48 s ago",
    speed: "Idle",
  },
  {
    vehicleId: "VH-16",
    area: "Avondale",
    x: 372,
    y: 214,
    updated: "1 min ago",
    speed: "Parked",
  },
  {
    vehicleId: "VH-17",
    area: "Eastlea",
    x: 664,
    y: 352,
    updated: "35 s ago",
    speed: "Idle",
  },
  {
    vehicleId: "VH-18",
    area: "Belgravia",
    x: 468,
    y: 300,
    updated: "2 min ago",
    speed: "Parked",
  },
  {
    vehicleId: "VH-19",
    area: "Waterfalls",
    x: 590,
    y: 440,
    updated: "4 min ago",
    speed: "Parked",
  },
];

export type DriverEmployment = {
  driverId: string;
  name?: string;
  startedOn: string;
  status: "active" | "probation" | "left";
  endedOn?: string;
  leftReason?: string;
  vehicles: { vehicleId: string; from: string; to?: string; days: number }[];
  warnings: {
    id: string;
    date: string;
    type: "Safety" | "Cash" | "Conduct" | "Council";
    detail: string;
    severity: "low" | "medium" | "high";
  }[];
};

export const sampleEmployment: DriverEmployment[] = [
  {
    driverId: "DRV-10",
    startedOn: "2026-11-12",
    status: "active",
    vehicles: [{ vehicleId: "VH-10", from: "2026-11-12", days: 1 }],
    warnings: [],
  },
  {
    driverId: "DRV-11",
    startedOn: "2026-11-09",
    status: "active",
    vehicles: [{ vehicleId: "VH-11", from: "2026-11-09", days: 4 }],
    warnings: [
      {
        id: "WRN-22",
        date: "2026-10-28",
        type: "Council",
        detail: "Council fine HCC-11402 · picking up at an undesignated point.",
        severity: "medium",
      },
    ],
  },
  {
    driverId: "DRV-12",
    startedOn: "2026-11-03",
    status: "active",
    vehicles: [{ vehicleId: "VH-12", from: "2026-11-03", days: 10 }],
    warnings: [
      {
        id: "WRN-21",
        date: "2026-11-10",
        type: "Safety",
        detail: "Failed pre-trip sobriety check (0.02) and was stood down.",
        severity: "high",
      },
      {
        id: "WRN-20",
        date: "2026-11-11",
        type: "Cash",
        detail: "$22.00 cash takings still not banked.",
        severity: "high",
      },
    ],
  },
  {
    driverId: "DRV-13",
    startedOn: "Invitation sent",
    status: "probation",
    vehicles: [{ vehicleId: "VH-13", from: "Pending sign-in", days: 0 }],
    warnings: [],
  },
  {
    driverId: "DRV-14",
    startedOn: "2026-10-28",
    status: "active",
    vehicles: [{ vehicleId: "VH-14", from: "2026-10-28", days: 16 }],
    warnings: [],
  },
  {
    driverId: "DRV-15",
    startedOn: "2026-10-21",
    status: "active",
    vehicles: [{ vehicleId: "VH-15", from: "2026-10-21", days: 23 }],
    warnings: [],
  },
  {
    driverId: "DRV-16",
    startedOn: "2026-10-14",
    status: "active",
    vehicles: [{ vehicleId: "VH-16", from: "2026-10-14", days: 30 }],
    warnings: [],
  },
  {
    driverId: "DRV-17",
    startedOn: "2026-10-07",
    status: "active",
    vehicles: [{ vehicleId: "VH-17", from: "2026-10-07", days: 37 }],
    warnings: [],
  },
  {
    driverId: "DRV-18",
    startedOn: "2026-09-30",
    status: "active",
    vehicles: [{ vehicleId: "VH-18", from: "2026-09-30", days: 44 }],
    warnings: [],
  },
  {
    driverId: "DRV-19",
    startedOn: "2026-09-22",
    status: "active",
    vehicles: [{ vehicleId: "VH-19", from: "2026-09-22", days: 52 }],
    warnings: [],
  },
  {
    driverId: "DRV-07",
    name: "Tafara Nyandoro",
    startedOn: "2026-02-10",
    status: "left",
    endedOn: "2026-09-02",
    leftReason: "Dismissed after failed sobriety checks and unbanked cash.",
    vehicles: [{ vehicleId: "VH-12", from: "2026-02-10", to: "2026-09-02", days: 204 }],
    warnings: [
      {
        id: "WRN-08",
        date: "2026-08-29",
        type: "Safety",
        detail: "Second failed sobriety check in one month. Stood down.",
        severity: "high",
      },
      {
        id: "WRN-07",
        date: "2026-08-21",
        type: "Cash",
        detail: "$140.00 in cash fares never banked.",
        severity: "high",
      },
    ],
  },
  {
    driverId: "DRV-08",
    name: "Kudakwashe Ncube",
    startedOn: "2026-04-03",
    status: "left",
    endedOn: "2026-09-18",
    leftReason: "Left the fleet · moved to a private hire company.",
    vehicles: [
      { vehicleId: "VH-10", from: "2026-04-03", to: "2026-07-31", days: 120 },
      { vehicleId: "VH-13", from: "2026-08-01", to: "2026-09-18", days: 49 },
    ],
    warnings: [
      {
        id: "WRN-09",
        date: "2026-07-12",
        type: "Conduct",
        detail: "Late handovers three days in a row.",
        severity: "low",
      },
    ],
  },
];

export function documentsFor(vehicleId: string, documents: ComplianceDocument[] = sampleDocuments) {
  return documents.filter((doc) => doc.vehicleId === vehicleId);
}

export type RosterStatus = "scheduled" | "active" | "completed" | "missed";

export type RosterShift = {
  id: string;
  driverId: string;
  date: string;
  start: string;
  end: string;
  vehicleId: string | null;
  status: RosterStatus;
  note?: string;
  clockIn?: string;
  clockOut?: string;
};

export type LeaveKind = "Annual" | "Sick" | "Compassionate" | "Unpaid";

export type LeaveRequest = {
  id: string;
  driverId: string;
  kind: LeaveKind;
  from: string;
  to: string;
  days: number;
  reason: string;
  status: "pending" | "approved" | "declined";
  filedOn: string;
  decidedBy?: string;
  decidedOn?: string;
  note?: string;
};

export type IncidentKind = "Collision" | "Breakdown" | "Theft" | "Assault" | "Near miss" | "Other";

export type Incident = {
  id: string;
  driverId: string;
  vehicleId: string;
  kind: IncidentKind;
  severity: "low" | "medium" | "high";
  occurredOn: string;
  location: string;
  detail: string;
  reportedBy: string;
  status: "open" | "acknowledged" | "resolved";
  policeCase?: string;
  photo?: string;
  acknowledgedBy?: string;
  resolution?: string;
  resolvedOn?: string;
};

export type SosAlert = {
  id: string;
  driverId: string;
  vehicleId: string;
  raisedOn: string;
  raisedAt: string;
  location: string;
  note?: string;
  status: "active" | "acknowledged" | "resolved";
  acknowledgedBy?: string;
  resolution?: string;
  resolvedOn?: string;
};

export function leaveDays(from: string, to: string) {
  if (!from || !to) return 0;
  const span = Date.parse(`${to}T00:00:00`) - Date.parse(`${from}T00:00:00`);
  if (Number.isNaN(span) || span < 0) return 0;
  return Math.round(span / 86_400_000) + 1;
}

export const sampleRosterShifts: RosterShift[] = [
  {
    id: "SHF-501",
    driverId: "DRV-10",
    date: SAMPLE_TODAY,
    start: "06:00",
    end: "18:00",
    vehicleId: "VH-10",
    status: "active",
    clockIn: "06:04",
  },
  {
    id: "SHF-502",
    driverId: "DRV-11",
    date: SAMPLE_TODAY,
    start: "06:30",
    end: "16:00",
    vehicleId: "VH-11",
    status: "active",
    clockIn: "06:26",
  },
  {
    id: "SHF-503",
    driverId: "DRV-12",
    date: SAMPLE_TODAY,
    start: "07:00",
    end: "17:00",
    vehicleId: "VH-12",
    status: "missed",
    note: "Stood down after the 10 Nov sobriety fail. Dispatch to confirm fitness before the next shift.",
  },
  {
    id: "SHF-504",
    driverId: "DRV-14",
    date: SAMPLE_TODAY,
    start: "06:00",
    end: "12:00",
    vehicleId: "VH-14",
    status: "completed",
    clockIn: "05:58",
    clockOut: "12:06",
  },
  {
    id: "SHF-505",
    driverId: "DRV-15",
    date: SAMPLE_TODAY,
    start: "06:30",
    end: "18:00",
    vehicleId: "VH-15",
    status: "active",
    clockIn: "06:31",
  },
  {
    id: "SHF-506",
    driverId: "DRV-16",
    date: SAMPLE_TODAY,
    start: "07:00",
    end: "17:00",
    vehicleId: "VH-16",
    status: "scheduled",
  },
  {
    id: "SHF-507",
    driverId: "DRV-17",
    date: SAMPLE_TODAY,
    start: "06:00",
    end: "16:00",
    vehicleId: "VH-17",
    status: "active",
    clockIn: "05:57",
  },
  {
    id: "SHF-508",
    driverId: "DRV-18",
    date: SAMPLE_TODAY,
    start: "06:30",
    end: "18:00",
    vehicleId: "VH-18",
    status: "scheduled",
  },
  {
    id: "SHF-509",
    driverId: "DRV-19",
    date: SAMPLE_TODAY,
    start: "07:00",
    end: "17:00",
    vehicleId: "VH-19",
    status: "scheduled",
  },
  {
    id: "SHF-510",
    driverId: "DRV-10",
    date: isoFromSampleToday(1),
    start: "06:00",
    end: "18:00",
    vehicleId: "VH-10",
    status: "scheduled",
  },
  {
    id: "SHF-511",
    driverId: "DRV-11",
    date: isoFromSampleToday(1),
    start: "06:30",
    end: "16:00",
    vehicleId: "VH-11",
    status: "scheduled",
  },
  {
    id: "SHF-512",
    driverId: "DRV-12",
    date: isoFromSampleToday(1),
    start: "07:00",
    end: "17:00",
    vehicleId: "VH-12",
    status: "scheduled",
  },
  {
    id: "SHF-513",
    driverId: "DRV-14",
    date: isoFromSampleToday(1),
    start: "06:00",
    end: "16:00",
    vehicleId: "VH-14",
    status: "scheduled",
  },
  {
    id: "SHF-514",
    driverId: "DRV-15",
    date: isoFromSampleToday(1),
    start: "06:30",
    end: "18:00",
    vehicleId: "VH-15",
    status: "scheduled",
  },
  {
    id: "SHF-515",
    driverId: "DRV-16",
    date: isoFromSampleToday(1),
    start: "07:00",
    end: "17:00",
    vehicleId: "VH-16",
    status: "scheduled",
  },
  {
    id: "SHF-516",
    driverId: "DRV-17",
    date: isoFromSampleToday(2),
    start: "06:00",
    end: "16:00",
    vehicleId: "VH-17",
    status: "scheduled",
  },
];

export const sampleLeaveRequests: LeaveRequest[] = [
  {
    id: "LV-401",
    driverId: "DRV-16",
    kind: "Sick",
    from: isoFromSampleToday(3),
    to: isoFromSampleToday(3),
    days: 1,
    reason: "Flu · doctor advised one day off.",
    status: "pending",
    filedOn: SAMPLE_TODAY,
  },
  {
    id: "LV-402",
    driverId: "DRV-18",
    kind: "Compassionate",
    from: isoFromSampleToday(5),
    to: isoFromSampleToday(6),
    days: 2,
    reason: "Family funeral in Mutare.",
    status: "approved",
    filedOn: isoFromSampleToday(-2),
    decidedBy: "Farai Chuma",
    decidedOn: isoFromSampleToday(-1),
    note: "Cover arranged with DRV-14.",
  },
  {
    id: "LV-403",
    driverId: "DRV-12",
    kind: "Annual",
    from: isoFromSampleToday(7),
    to: isoFromSampleToday(9),
    days: 3,
    reason: "Annual leave booked in October.",
    status: "declined",
    filedOn: isoFromSampleToday(-3),
    decidedBy: "Farai Chuma",
    decidedOn: isoFromSampleToday(-2),
    note: "Cover is short that weekend. Reapply for the following week.",
  },
  {
    id: "LV-404",
    driverId: "DRV-17",
    kind: "Annual",
    from: isoFromSampleToday(11),
    to: isoFromSampleToday(14),
    days: 4,
    reason: "Trip to Victoria Falls with family.",
    status: "pending",
    filedOn: SAMPLE_TODAY,
  },
];

export const sampleIncidents: Incident[] = [
  {
    id: "INC-501",
    driverId: "DRV-11",
    vehicleId: "VH-11",
    kind: "Collision",
    severity: "medium",
    occurredOn: isoFromSampleToday(-1),
    location: "Second Street Extension, Eastlea",
    detail:
      "Rear-ended at low speed at the Eastlea robots. Bumper cracked, no injuries. Third-party details exchanged.",
    reportedBy: "Casper",
    status: "acknowledged",
    policeCase: "CR-114/11/26",
    acknowledgedBy: "Farai Chuma",
  },
  {
    id: "INC-502",
    driverId: "DRV-12",
    vehicleId: "VH-12",
    kind: "Breakdown",
    severity: "low",
    occurredOn: isoFromSampleToday(-3),
    location: "King George Road, Avondale",
    detail: "Clutch slipped and the cab stalled. Towed to the workshop.",
    reportedBy: "Mafukidze",
    status: "resolved",
    resolution: "Clutch cable replaced at the workshop. Vehicle back in service.",
    resolvedOn: isoFromSampleToday(-2),
  },
  {
    id: "INC-503",
    driverId: "DRV-14",
    vehicleId: "VH-14",
    kind: "Near miss",
    severity: "low",
    occurredOn: SAMPLE_TODAY,
    location: "Samora Machel Avenue, CBD",
    detail:
      "A kombi swerved into the lane without indicating. No contact, passenger shaken. Dashcam clip saved.",
    reportedBy: "Emmanuel",
    status: "open",
  },
];

export const sampleSosAlerts: SosAlert[] = [
  {
    id: "SOS-601",
    driverId: "DRV-15",
    vehicleId: "VH-15",
    raisedOn: SAMPLE_TODAY,
    raisedAt: "13:42",
    location: "Borrowdale Road, near Sam Levy's Village",
    note: "Two men following the cab on foot after a fare dispute.",
    status: "active",
  },
  {
    id: "SOS-602",
    driverId: "DRV-19",
    vehicleId: "VH-19",
    raisedOn: isoFromSampleToday(-2),
    raisedAt: "21:08",
    location: "Chiremba Road, Msasa Park",
    note: "Passenger refused to exit and threatened the driver.",
    status: "resolved",
    acknowledgedBy: "Rutendo Chuma",
    resolution: "Support called the driver, stayed on the line, and alerted ZRP Highlands.",
    resolvedOn: isoFromSampleToday(-2),
  },
];

export function expiryTone(iso: string): "overdue" | "critical" | "soon" | "ok" {
  const days = daysUntil(iso);
  if (days < 0) return "overdue";
  if (days <= 7) return "critical";
  if (days <= 30) return "soon";
  return "ok";
}

export function expiryLabel(iso: string) {
  const days = daysUntil(iso);
  if (days < 0) return `${Math.abs(days)} ${Math.abs(days) === 1 ? "day" : "days"} overdue`;
  if (days === 0) return "Expires today";
  return `${days} ${days === 1 ? "day" : "days"} left`;
}

export function expiryTagTone(tone: ReturnType<typeof expiryTone>) {
  if (tone === "overdue") return "danger" as const;
  if (tone === "critical") return "warn" as const;
  if (tone === "soon") return "info" as const;
  return "success" as const;
}

export type ComplianceAlert = {
  id: string;
  vehicleId: string;
  vehicle: string;
  label: string;
  date: string;
  tone: "overdue" | "critical" | "soon" | "ok";
  source: "Document" | "Tracker";
  docId?: string;
};

export function complianceAlerts(
  vehicles: Vehicle[] = sampleVehicles,
  documents: ComplianceDocument[] = sampleDocuments,
): ComplianceAlert[] {
  const plateFor = (id: string) => vehicles.find((item) => item.id === id)?.plate ?? id;
  const docAlerts: ComplianceAlert[] = documents
    .filter((doc) => vehicles.some((vehicle) => vehicle.id === doc.vehicleId))
    .map((doc) => ({
      id: doc.id,
      vehicleId: doc.vehicleId,
      vehicle: plateFor(doc.vehicleId),
      label: doc.kind,
      date: doc.expiresOn,
      tone: expiryTone(doc.expiresOn),
      source: "Document" as const,
      docId: doc.id,
    }));
  const trackerAlerts: ComplianceAlert[] = vehicles.map((vehicle) => ({
    id: vehicle.tracker.id,
    vehicleId: vehicle.id,
    vehicle: plateFor(vehicle.id),
    label: "Tracker recharge",
    date: vehicle.tracker.expiresOn,
    tone: expiryTone(vehicle.tracker.expiresOn),
    source: "Tracker" as const,
  }));
  const order = { overdue: 0, critical: 1, soon: 2, ok: 3 };
  return [...docAlerts, ...trackerAlerts].sort(
    (a, b) => order[a.tone] - order[b.tone] || daysUntil(a.date) - daysUntil(b.date),
  );
}

export function complianceWarnings(
  vehicles: Vehicle[] = sampleVehicles,
  documents: ComplianceDocument[] = sampleDocuments,
) {
  return complianceAlerts(vehicles, documents).filter((alert) => alert.tone !== "ok");
}

export function complianceScore(documents: ComplianceDocument[] = sampleDocuments) {
  if (!documents.length) return 100;
  const valid = documents.filter((doc) => daysUntil(doc.expiresOn) >= 0).length;
  return Math.round((valid / documents.length) * 100);
}

export function serviceState(vehicle: Vehicle) {
  const kmRemaining =
    vehicle.service.intervalKm - (vehicle.odometer - vehicle.service.lastOdometer);
  const daysSince = -daysUntil(vehicle.service.lastOn);
  const due = kmRemaining <= 500 || daysSince >= 150;
  const overdue = kmRemaining <= 0 || daysSince >= 180;
  return {
    kmRemaining,
    daysSince,
    tone: overdue ? "overdue" : due ? "due" : "ok",
    label:
      kmRemaining <= 0
        ? "Service overdue"
        : `Service in ${Math.max(kmRemaining, 0).toLocaleString()} km`,
  } as const;
}

export function openFaults(faults: Fault[] = sampleFaults, vehicleId?: string) {
  return faults.filter(
    (fault) => fault.status !== "fixed" && (vehicleId ? fault.vehicleId === vehicleId : true),
  );
}

export function vehicleExpenses(vehicleId: string, expenses: Expense[] = sampleExpenses) {
  return expenses.filter((expense) => expense.vehicleId === vehicleId);
}

export function vehicleGarageCost(vehicleId: string, visits: GarageVisit[] = sampleGarageVisits) {
  return visits
    .filter((visit) => visit.vehicleId === vehicleId)
    .reduce((total, visit) => total + visit.cost, 0);
}

export function cashTotals(records: CashRecord[] = sampleCash) {
  const pending = records
    .filter((record) => record.status === "pending")
    .reduce((total, record) => total + record.amount, 0);
  const overdue = records
    .filter((record) => record.status === "overdue")
    .reduce((total, record) => total + record.amount, 0);
  const disputed = records
    .filter((record) => record.status === "disputed")
    .reduce((total, record) => total + record.amount, 0);
  const banked = records
    .filter((record) => record.status === "banked")
    .reduce((total, record) => total + record.amount, 0);
  return { pending, overdue, disputed, banked, outstanding: pending + overdue + disputed };
}

export function cashForDriver(driverId: string, records: CashRecord[] = sampleCash) {
  return records.filter((record) => record.driverId === driverId);
}

export function expensesTotal(expenses: Expense[] = sampleExpenses) {
  return expenses.reduce((total, expense) => total + expense.amount, 0);
}

export function hiresIncome(hires: Hire[] = sampleHires) {
  return hires
    .filter((hire) => hire.status !== "cancelled")
    .reduce((total, hire) => total + hire.price, 0);
}

export function employmentFor(driverId: string, records: DriverEmployment[] = sampleEmployment) {
  return records.find((record) => record.driverId === driverId);
}

export function busiestAlertCount(
  documents: ComplianceDocument[] = sampleDocuments,
  vehicles: Vehicle[] = sampleVehicles,
  faults: Fault[] = sampleFaults,
  cash: CashRecord[] = sampleCash,
) {
  return (
    complianceWarnings(vehicles, documents).length +
    openFaults(faults).length +
    cash.filter((record) => record.status === "overdue" || record.status === "disputed").length
  );
}

export function assignmentForDriver(
  driverId: string,
  assignments: Assignment[] = sampleAssignments,
) {
  return (
    assignments.find(
      (assignment) => assignment.driverId === driverId && assignment.status === "active",
    ) ??
    assignments.find(
      (assignment) => assignment.driverId === driverId && assignment.status === "assigned",
    )
  );
}

export function vehicleForDriver(driverId: string, vehicles: Vehicle[] = sampleVehicles) {
  return vehicles.find((vehicle) => vehicle.driverId === driverId);
}

export function vehicleReadyForDuty(vehicle: Vehicle | undefined) {
  return Boolean(vehicle) && vehicle!.status !== "workshop";
}

export function blacklistMatch(
  name: string,
  phone: string,
  entries: BlacklistEntry[] = sampleBlacklist,
) {
  const digits = (value: string) => value.replace(/\D/g, "");
  const nameKey = name.trim().toLowerCase();
  const phoneKey = digits(phone);
  return entries.find(
    (entry) =>
      (nameKey && entry.name.trim().toLowerCase() === nameKey) ||
      (phoneKey.length >= 6 && digits(entry.phone) === phoneKey),
  );
}

export function todayCheckFor(driverId: string, checks: PreTripCheck[] = sampleChecks) {
  return checks.find((check) => check.driverId === driverId && check.date === SAMPLE_TODAY);
}

export function ownerAccountLabel() {
  return `${ownerAccount.name} · ${ownerAccount.fleet}`;
}
