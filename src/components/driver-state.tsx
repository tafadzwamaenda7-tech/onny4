import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { defaultSettings, type AppSettings } from "@/lib/app-settings";
import {
  roadReportLabels,
  sampleRoadReports,
  type RoadReport,
  type RoadReportKind,
} from "@/lib/road-assistant";
import type { LonLat } from "@/lib/road-route";
import { awaitingTier2, needsTier2, signatureMatches } from "@/lib/approvals";
import { can, deniedMessage } from "@/lib/permissions";
import {
  clearDemoSnapshot,
  DEMO_STORAGE_VERSION,
  readDemoSnapshot,
  writeDemoSnapshot,
} from "@/lib/demo-persistence";
import {
  ownerAccount,
  sampleDrivers,
  sampleTrips,
  type Driver,
  type DriverStatus,
  type OwnerProfile,
} from "@/lib/driver-sample";
import {
  cashReconciliation,
  nextReconciliationId,
  sampleReconciliationRuns,
  type ReconciliationRun,
} from "@/lib/ledger";
import {
  kindLabel,
  partnerContacts,
  sampleThreads,
  sampleUnread,
  type ChatContact,
  type ChatMessage,
} from "@/lib/chat-sample";
import {
  accountRoleLabel,
  accountRoleScopes,
  roleScopes,
  sampleArrests,
  sampleAssets,
  sampleAssignments,
  sampleAudit,
  sampleBlacklist,
  sampleCash,
  sampleChecks,
  sampleDocuments,
  sampleDriverDocuments,
  sampleEmployment,
  sampleExpenses,
  sampleFaults,
  sampleFuelLogs,
  sampleGarageVisits,
  sampleHires,
  sampleIncidents,
  sampleLeaveRequests,
  sampleLocations,
  sampleRosterShifts,
  sampleSettlements,
  sampleShifts,
  sampleSosAlerts,
  sampleStaff,
  sampleVehicles,
  SAMPLE_TODAY,
  SOBRIETY_LIMIT,
  sobrietyObservations,
  sobrietyVerdict,
  todayCheckFor,
  leaveDays,
  type ArrestRecord,
  type AccountRole,
  type Assignment,
  type AuditEntry,
  type BlacklistEntry,
  type CashRecord,
  type ComplianceDocument,
  type DriverDocument,
  type DriverDocumentKind,
  type DriverEmployment,
  type Expense,
  type ExpenseCategory,
  type Fault,
  type FuelLog,
  type GarageVisit,
  type Hire,
  type Incident,
  type IncidentKind,
  type LeaveKind,
  type LeaveRequest,
  type PreTripCheck,
  type RosterShift,
  type RosterStatus,
  type Settlement,
  type SobrietyTest,
  type Shift,
  type SosAlert,
  type StaffMember,
  type StaffRole,
  type Vehicle,
  type VehicleAsset,
  type VehicleLocation,
} from "@/lib/fleet-sample";
import {
  dueOnFor,
  nextTicketId,
  sampleSupportTickets,
  type SupportTicket,
  type TicketCategory,
  type TicketChannel,
  type TicketPriority,
  type TicketStatus,
} from "@/lib/support-sample";
import {
  jobOutstandingParts,
  jobTotal,
  nextJobId,
  nextOrderId,
  sampleJobCards,
  samplePartOrders,
  type JobCard,
  type JobStatus,
  type PartOrder,
  type PartOrderStatus,
} from "@/lib/workshop-sample";
import {
  advanceQuests,
  defaultContinuousRides,
  driverBalance,
  instantPayFee,
  makeRideOffer,
  rideGross,
  rideNet,
  roundMoney,
  sampleCashoutRequests,
  sampleDestinationModes,
  sampleDriverVerifications,
  sampleEarningsGoals,
  samplePitStops,
  sampleQuests,
  sampleRideOffers,
  sampleSurgeZones,
  driverVerificationKinds,
  type CashoutMethod,
  type CashoutRequest,
  type DestinationMode,
  type DriverVerification,
  type DriverVerificationKind,
  type PitStop,
  type RideOffer,
  type RideQuest,
  type SurgeZone,
} from "@/lib/rides";

type NewDriver = {
  name: string;
  phone: string;
  vehicleId: string | null;
  seats: number;
  photo?: string;
};
type NewService = {
  vehicleId: string;
  date: string;
  odometer: number;
  garage: string;
  cost: number;
  note: string;
  photo?: string;
  photoName?: string;
};

type NewFault = {
  vehicleId: string;
  title: string;
  severity: Fault["severity"];
  estimate: number;
  note: string;
  photo?: string;
};

type NewTicket = {
  vehicleId: string;
  authority: ArrestRecord["authority"];
  offence: string;
  fine: number;
  reference: string;
  photo?: string;
};

type NewExpense = {
  date: string;
  vehicleId: string | null;
  category: ExpenseCategory;
  note: string;
  amount: number;
  paidFrom: Expense["paidFrom"];
  receipt?: string;
  receiptName?: string;
};

type NewCash = {
  driverId: string;
  amount: number;
  source: CashRecord["source"];
  note: string;
  photo?: string;
  photoName?: string;
};

type NewAsset = {
  vehicleId: string;
  kind: VehicleAsset["kind"];
  description: string;
  fittedOn: string;
  cost: number;
  supplier: string;
  detail: string;
  receipt?: string;
  receiptName?: string;
};

type NewVehicle = {
  plate: string;
  year: number;
  colour: string;
  seats: number;
  odometer: number;
  acquiredOn: string;
  status: Vehicle["status"];
  trackerExpiresOn: string;
  monthlyUsd: number;
};

type VehicleUpdate = NewVehicle & { driverId: string | null };

type NewFuel = {
  vehicleId: string;
  date: string;
  odometer: number;
  litres: number;
  cost: number;
  station: string;
  receipt?: string;
  receiptName?: string;
};

type NewDriverDocument = {
  driverId: string;
  kind: DriverDocumentKind;
  reference: string;
  issuer: string;
  expiresOn: string;
  photo?: string;
};

type NewAssignment = {
  driverId: string;
  vehicleId: string;
  kind: Assignment["kind"];
  destination: string;
  days: number;
  fare: number;
  client?: string;
  hireId?: string;
};

type NewRosterShift = {
  driverId: string;
  date: string;
  start: string;
  end: string;
  vehicleId: string | null;
  note?: string;
};

type NewLeave = {
  driverId: string;
  kind: LeaveKind;
  from: string;
  to: string;
  reason: string;
};

type NewIncident = {
  driverId: string;
  vehicleId: string;
  kind: IncidentKind;
  severity: Incident["severity"];
  occurredOn: string;
  location: string;
  detail: string;
  policeCase?: string;
  photo?: string;
};

type NewSos = {
  driverId: string;
  location: string;
  note?: string;
};

type NewRoadReport = {
  kind: RoadReportKind;
  area: string;
  detail: string;
  point: LonLat;
  delayMinutes: number;
};

type AssignResult = { ok: true; id: string; held?: boolean } | { ok: false; error: string };

type NewCheck = {
  driverId: string;
  vehicleId: string;
  reading: number;
  observations: Omit<SobrietyTest, "reading">;
  walkAround: string[];
  note: string;
};

type NewStaff = { name: string; phone: string; role: StaffRole; photo?: string };
type NewBlacklist = { name: string; phone: string; reason: string };
type NewPartner = {
  name: string;
  kind: "client" | "supplier" | "workshop";
  phone: string;
  contactNote: string;
  photo?: string;
};
type NewDeparture = { driverId: string; reason: string; endedOn: string };
type NewHire = {
  client: string;
  clientId?: string;
  destination: string;
  startOn: string;
  days: number;
  price: number;
  notes?: string;
};
type DriverUpdate = {
  name: string;
  phone: string;
  seats: number;
  vehicleId: string | null;
  photo: string;
};
type PartnerUpdate = {
  name: string;
  phone: string;
  kind: Exclude<ChatContact["kind"], "driver">;
  contactNote: string;
  photo: string;
};
type NewSupportTicket = {
  subject: string;
  category: TicketCategory;
  priority: TicketPriority;
  requester: string;
  requesterKind: SupportTicket["requesterKind"];
  requesterId?: string;
  channel: TicketChannel;
  detail: string;
  linkedRef?: string;
};
export type VerificationDocument = {
  id: string;
  label: string;
  fileName: string;
  submittedOn: string;
};

export const verificationLabels = [
  "Business registration",
  "Owner national identity document",
  "Fleet insurance",
  "Vehicle registrations",
] as const;

type PersistedDemo = {
  version: number;
  profile: OwnerProfile;
  drivers: Driver[];
  partners: ChatContact[];
  threads: Record<string, ChatMessage[]>;
  unread: Record<string, number>;
  vehicles: Vehicle[];
  documents: ComplianceDocument[];
  faults: Fault[];
  arrests: ArrestRecord[];
  garageVisits: GarageVisit[];
  assets: VehicleAsset[];
  fuelLogs: FuelLog[];
  driverDocuments: DriverDocument[];
  verificationDocuments: VerificationDocument[];
  rosterShifts: RosterShift[];
  leaveRequests: LeaveRequest[];
  incidents: Incident[];
  sosAlerts: SosAlert[];
  roadReports: RoadReport[];
  supportTickets: SupportTicket[];
  jobCards: JobCard[];
  partOrders: PartOrder[];
  expenses: Expense[];
  hires: Hire[];
  cashRecords: CashRecord[];
  assignments: Assignment[];
  tripProgress: Record<string, number>;
  checks: PreTripCheck[];
  staff: StaffMember[];
  activeRole: AccountRole;
  actingDriverId: string;
  audit: AuditEntry[];
  blacklist: BlacklistEntry[];
  employment: DriverEmployment[];
  settlements: Settlement[];
  reconciliationRuns: ReconciliationRun[];
  settings: AppSettings;
  rides: RideOffer[];
  quests: RideQuest[];
  cashouts: CashoutRequest[];
  destinationModes: DestinationMode[];
  pitStops: PitStop[];
  driverVerifications: DriverVerification[];
  earningsGoals: Record<string, number>;
  continuousRides: Record<string, boolean>;
};

type NewJobCard = {
  vehicleId: string;
  title: string;
  detail: string;
  garage: string;
  estimate: number;
  labourCost: number;
  mechanic: string;
  faultId?: string;
  photo?: string;
  photoName?: string;
};
type JobCardUpdate = {
  title: string;
  detail: string;
  garage: string;
  estimate: number;
  labourCost: number;
  mechanic: string;
  photo?: string;
  photoName?: string;
};
type NewPartOrder = {
  jobId: string;
  supplierId: string;
  description: string;
  quantity: number;
  unitCost: number;
  expectedOn?: string;
  note?: string;
};

type FleetState = {
  vehicles: Vehicle[];
  documents: ComplianceDocument[];
  faults: Fault[];
  garageVisits: GarageVisit[];
  assets: VehicleAsset[];
  arrests: ArrestRecord[];
  hires: Hire[];
  expenses: Expense[];
  cashRecords: CashRecord[];
  assignments: Assignment[];
  tripProgress: Record<string, number>;
  checks: PreTripCheck[];
  staff: StaffMember[];
  audit: AuditEntry[];
  blacklist: BlacklistEntry[];
  settlements: Settlement[];
  reconciliationRuns: ReconciliationRun[];
  runReconciliation: (note: string) => AssignResult;
  settleSettlement: (id: string) => AssignResult;
  shifts: Shift[];
  locations: VehicleLocation[];
  employment: DriverEmployment[];
  fuelLogs: FuelLog[];
  driverDocuments: DriverDocument[];
  verificationDocuments: VerificationDocument[];
  submitVerificationDocument: (label: string, fileName: string) => AssignResult;
  removeVerificationDocument: (label: string) => AssignResult;
  settings: AppSettings;
  updateSettings: (patch: Partial<AppSettings>) => AssignResult;
  rides: RideOffer[];
  surgeZones: SurgeZone[];
  quests: RideQuest[];
  cashouts: CashoutRequest[];
  destinationModes: DestinationMode[];
  pitStops: PitStop[];
  driverVerifications: DriverVerification[];
  earningsGoals: Record<string, number>;
  continuousRides: Record<string, boolean>;
  requestRideOffer: (driverId: string) => AssignResult;
  acceptRide: (id: string) => AssignResult;
  declineRide: (id: string, reason: string) => AssignResult;
  arriveRide: (id: string) => AssignResult;
  startRide: (id: string, pin: string) => AssignResult;
  completeRide: (id: string, stars: number, blockRider: boolean) => AssignResult;
  setDestinationMode: (driverId: string, destination: string, arriveBy: string) => AssignResult;
  clearDestinationMode: (driverId: string) => AssignResult;
  setPitStop: (driverId: string, active: boolean, reason: string) => AssignResult;
  requestCashout: (driverId: string, amount: number, method: CashoutMethod) => AssignResult;
  decideCashout: (id: string, decision: "paid" | "rejected", note?: string) => AssignResult;
  submitDriverVerification: (
    driverId: string,
    kind: DriverVerificationKind,
    fileName: string,
    expiresOn: string,
    file?: string,
  ) => AssignResult;
  decideDriverVerification: (
    id: string,
    decision: "verified" | "rejected",
    note?: string,
  ) => AssignResult;
  removeDriverVerification: (id: string) => AssignResult;
  setEarningsGoal: (driverId: string, amount: number) => AssignResult;
  setContinuousRides: (driverId: string, value: boolean) => AssignResult;
  renewDocument: (docId: string, expiresOn: string, photo?: string) => void;
  addVehicle: (input: NewVehicle) => AssignResult;
  updateVehicle: (id: string, input: VehicleUpdate) => AssignResult;
  removeVehicle: (id: string) => AssignResult;
  logFuel: (input: NewFuel) => AssignResult;
  updateOdometer: (vehicleId: string, km: number) => AssignResult;
  addDriverDocument: (input: NewDriverDocument) => AssignResult;
  renewDriverDocument: (id: string, expiresOn: string, photo?: string) => AssignResult;
  removeDriverDocument: (id: string) => AssignResult;
  rosterShifts: RosterShift[];
  leaveRequests: LeaveRequest[];
  incidents: Incident[];
  sosAlerts: SosAlert[];
  roadReports: RoadReport[];
  reportRoad: (input: NewRoadReport) => AssignResult;
  confirmRoadReport: (id: string) => AssignResult;
  clearRoadReport: (id: string) => AssignResult;
  supportTickets: SupportTicket[];
  createSupportTicket: (input: NewSupportTicket) => AssignResult;
  setSupportTicketStatus: (id: string, status: TicketStatus) => AssignResult;
  addSupportTicketNote: (id: string, note: string) => AssignResult;
  assignSupportTicket: (id: string, assignee: string) => AssignResult;
  jobCards: JobCard[];
  partOrders: PartOrder[];
  createJobCard: (input: NewJobCard) => AssignResult;
  updateJobCard: (id: string, input: JobCardUpdate) => AssignResult;
  setJobStatus: (id: string, status: JobStatus) => AssignResult;
  createPartOrder: (input: NewPartOrder) => AssignResult;
  setPartOrderStatus: (id: string, status: PartOrderStatus) => AssignResult;
  scheduleShift: (input: NewRosterShift) => AssignResult;
  setShiftStatus: (id: string, status: RosterStatus) => AssignResult;
  requestLeave: (input: NewLeave) => AssignResult;
  decideLeave: (id: string, decision: "approved" | "declined", note?: string) => AssignResult;
  reportIncident: (input: NewIncident) => AssignResult;
  acknowledgeIncident: (id: string) => AssignResult;
  resolveIncident: (id: string, resolution: string) => AssignResult;
  raiseSos: (input: NewSos) => AssignResult;
  acknowledgeSos: (id: string) => AssignResult;
  resolveSos: (id: string, resolution: string) => AssignResult;
  logService: (input: NewService) => void;
  addAsset: (input: NewAsset) => void;
  reportFault: (input: NewFault) => void;
  reportTicket: (input: NewTicket) => void;
  decideTicket: (id: string, decision: "approved" | "declined") => AssignResult;
  setFaultStatus: (id: string, status: Fault["status"]) => AssignResult;
  rechargeTracker: (vehicleId: string, expiresOn: string) => void;
  setTrackerAutoRecharge: (vehicleId: string, value: boolean) => string;
  logExpense: (input: NewExpense) => void;
  deleteExpense: (id: string) => void;
  recordCash: (input: NewCash) => void;
  markCashBanked: (id: string) => AssignResult;
  confirmCashHandIn: (id: string) => AssignResult;
  signOffCashHandIn: (id: string, signature: string) => AssignResult;
  disputeCashHandIn: (id: string, note: string) => AssignResult;
  bankAllCash: () => { count: number; total: number; held: number };
  assignJob: (input: NewAssignment) => AssignResult;
  createHire: (input: NewHire) => AssignResult;
  updateHire: (id: string, input: NewHire) => AssignResult;
  cancelHire: (id: string) => AssignResult;
  cancelAssignment: (id: string) => AssignResult;
  startAssignment: (id: string) => AssignResult;
  completeAssignment: (id: string) => void;
  recordCheck: (input: NewCheck) => void;
  addStaff: (input: NewStaff) => void;
  setStaffRole: (id: string, role: StaffRole) => AssignResult;
  removeStaff: (id: string) => AssignResult;
  addBlacklist: (input: NewBlacklist) => void;
  removeBlacklist: (id: string) => void;
};

type DriverState = FleetState & {
  profile: OwnerProfile;
  setProfile: (value: OwnerProfile) => void;
  drivers: Driver[];
  addDriver: (input: NewDriver) => Driver | null;
  updateDriver: (id: string, input: DriverUpdate) => AssignResult;
  setDriverStatus: (id: string, status: DriverStatus) => void;
  recordDeparture: (input: NewDeparture) => void;
  partners: ChatContact[];
  addPartner: (input: NewPartner) => ChatContact | null;
  updatePartner: (id: string, input: PartnerUpdate) => AssignResult;
  removePartner: (id: string) => void;
  threads: Record<string, ChatMessage[]>;
  unread: Record<string, number>;
  sendChat: (contactId: string, text: string, image?: string) => void;
  deleteMessage: (contactId: string, messageId: string) => void;
  markChatRead: (contactId: string) => void;
  activeRole: AccountRole;
  switchRole: (role: AccountRole) => void;
  resetDemoData: () => void;
  actingDriverId: string;
  driver: Driver | null;
  setActingDriver: (id: string) => void;
  initials: string;
};

const DriverContext = createContext<DriverState | null>(null);

let auditCounter = 200;

function isoAfter(iso: string, days: number) {
  const date = new Date(`${iso}T00:00:00`);
  date.setDate(date.getDate() + days);
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${date.getFullYear()}-${month}-${day}`;
}

// Give each live assignment a different starting point so the map does not
// stack every moving vehicle on the same spot.
function seedTripProgress(assignments: readonly Assignment[]) {
  const starts = [0.24, 0.41, 0.58, 0.12, 0.7, 0.33];
  return Object.fromEntries(
    assignments
      .filter((assignment) => assignment.status === "active")
      .map((assignment, index) => [assignment.id, starts[index % starts.length] ?? 0.24]),
  ) as Record<string, number>;
}

export function DriverStateProvider({ children }: { children: ReactNode }) {
  const [profile, setProfile] = useState<OwnerProfile>({
    name: ownerAccount.name,
    fleet: ownerAccount.fleet,
    city: ownerAccount.city,
    photo: ownerAccount.photo,
  });
  const [drivers, setDrivers] = useState<Driver[]>(sampleDrivers);
  const [partners, setPartners] = useState<ChatContact[]>(partnerContacts);
  const [threads, setThreads] = useState<Record<string, ChatMessage[]>>(sampleThreads);
  const [unread, setUnread] = useState<Record<string, number>>(sampleUnread);
  const [vehicles, setVehicles] = useState<Vehicle[]>(sampleVehicles);
  const [documents, setDocuments] = useState<ComplianceDocument[]>(sampleDocuments);
  const [faults, setFaults] = useState<Fault[]>(sampleFaults);
  const [arrests, setArrests] = useState<ArrestRecord[]>(sampleArrests);
  const [garageVisits, setGarageVisits] = useState<GarageVisit[]>(sampleGarageVisits);
  const [assets, setAssets] = useState<VehicleAsset[]>(sampleAssets);
  const [fuelLogs, setFuelLogs] = useState<FuelLog[]>(sampleFuelLogs);
  const [driverDocuments, setDriverDocuments] = useState<DriverDocument[]>(sampleDriverDocuments);
  const [verificationDocuments, setVerificationDocuments] = useState<VerificationDocument[]>([]);
  const [rosterShifts, setRosterShifts] = useState<RosterShift[]>(sampleRosterShifts);
  const [leaveRequests, setLeaveRequests] = useState<LeaveRequest[]>(sampleLeaveRequests);
  const [incidents, setIncidents] = useState<Incident[]>(sampleIncidents);
  const [sosAlerts, setSosAlerts] = useState<SosAlert[]>(sampleSosAlerts);
  const [roadReports, setRoadReports] = useState<RoadReport[]>(sampleRoadReports);
  const [supportTickets, setSupportTickets] = useState<SupportTicket[]>(sampleSupportTickets);
  const [jobCards, setJobCards] = useState<JobCard[]>(sampleJobCards);
  const [partOrders, setPartOrders] = useState<PartOrder[]>(samplePartOrders);
  const [expenses, setExpenses] = useState<Expense[]>(sampleExpenses);
  const [hires, setHires] = useState<Hire[]>(sampleHires);
  const [cashRecords, setCashRecords] = useState<CashRecord[]>(sampleCash);
  const [assignments, setAssignments] = useState<Assignment[]>(sampleAssignments);
  const [tripProgress, setTripProgress] = useState<Record<string, number>>(
    seedTripProgress(sampleAssignments),
  );
  const [checks, setChecks] = useState<PreTripCheck[]>(sampleChecks);
  const [staff, setStaff] = useState<StaffMember[]>(sampleStaff);
  const [activeRole, setActiveRole] = useState<AccountRole>("owner");
  const [actingDriverId, setActingDriverId] = useState<string>(sampleDrivers[0]?.id ?? "");
  const [audit, setAudit] = useState<AuditEntry[]>(sampleAudit);
  const [blacklist, setBlacklist] = useState<BlacklistEntry[]>(sampleBlacklist);
  const [employment, setEmployment] = useState<DriverEmployment[]>(sampleEmployment);
  const [settlements, setSettlements] = useState<Settlement[]>(sampleSettlements);
  const [reconciliationRuns, setReconciliationRuns] =
    useState<ReconciliationRun[]>(sampleReconciliationRuns);
  const [settings, setSettings] = useState<AppSettings>(defaultSettings);
  const [rides, setRides] = useState<RideOffer[]>(sampleRideOffers);
  const [quests, setQuests] = useState<RideQuest[]>(sampleQuests);
  const [cashouts, setCashouts] = useState<CashoutRequest[]>(sampleCashoutRequests);
  const [destinationModes, setDestinationModes] =
    useState<DestinationMode[]>(sampleDestinationModes);
  const [pitStops, setPitStops] = useState<PitStop[]>(samplePitStops);
  const [driverVerifications, setDriverVerifications] =
    useState<DriverVerification[]>(sampleDriverVerifications);
  const [earningsGoals, setEarningsGoals] = useState<Record<string, number>>(sampleEarningsGoals);
  const [continuousRides, setContinuousRidesState] =
    useState<Record<string, boolean>>(defaultContinuousRides);
  const [hydrated, setHydrated] = useState(false);

  // Hydrate after mount so server and first client render still match. This is
  // a local demo snapshot, never a remote account or server-held secret.
  useEffect(() => {
    const stored = readDemoSnapshot() as Partial<PersistedDemo> | null;
    if (stored) {
      if (stored.profile !== undefined) setProfile(stored.profile);
      if (stored.drivers !== undefined) setDrivers(stored.drivers);
      if (stored.partners !== undefined) setPartners(stored.partners);
      if (stored.threads !== undefined) setThreads(stored.threads);
      if (stored.unread !== undefined) setUnread(stored.unread);
      if (stored.vehicles !== undefined) setVehicles(stored.vehicles);
      if (stored.documents !== undefined) setDocuments(stored.documents);
      if (stored.faults !== undefined) setFaults(stored.faults);
      if (stored.arrests !== undefined) setArrests(stored.arrests);
      if (stored.garageVisits !== undefined) setGarageVisits(stored.garageVisits);
      if (stored.assets !== undefined) setAssets(stored.assets);
      if (stored.fuelLogs !== undefined) setFuelLogs(stored.fuelLogs);
      if (stored.driverDocuments !== undefined) setDriverDocuments(stored.driverDocuments);
      if (stored.verificationDocuments !== undefined) {
        setVerificationDocuments(stored.verificationDocuments);
      }
      if (stored.rosterShifts !== undefined) setRosterShifts(stored.rosterShifts);
      if (stored.leaveRequests !== undefined) setLeaveRequests(stored.leaveRequests);
      if (stored.incidents !== undefined) setIncidents(stored.incidents);
      if (stored.sosAlerts !== undefined) setSosAlerts(stored.sosAlerts);
      if (stored.roadReports !== undefined) setRoadReports(stored.roadReports);
      if (stored.supportTickets !== undefined) setSupportTickets(stored.supportTickets);
      if (stored.jobCards !== undefined) setJobCards(stored.jobCards);
      if (stored.partOrders !== undefined) setPartOrders(stored.partOrders);
      if (stored.expenses !== undefined) setExpenses(stored.expenses);
      if (stored.hires !== undefined) setHires(stored.hires);
      if (stored.cashRecords !== undefined) setCashRecords(stored.cashRecords);
      if (stored.assignments !== undefined) setAssignments(stored.assignments);
      setTripProgress(
        stored.tripProgress ?? seedTripProgress(stored.assignments ?? sampleAssignments),
      );
      if (stored.checks !== undefined) setChecks(stored.checks);
      if (stored.staff !== undefined) setStaff(stored.staff);
      if (stored.activeRole !== undefined) setActiveRole(stored.activeRole);
      if (stored.actingDriverId !== undefined) setActingDriverId(stored.actingDriverId);
      if (stored.audit !== undefined) setAudit(stored.audit);
      if (stored.blacklist !== undefined) setBlacklist(stored.blacklist);
      if (stored.employment !== undefined) setEmployment(stored.employment);
      if (stored.settlements !== undefined) setSettlements(stored.settlements);
      if (stored.reconciliationRuns !== undefined) {
        setReconciliationRuns(stored.reconciliationRuns);
      }
      if (stored.settings !== undefined) {
        setSettings({
          ...defaultSettings,
          ...stored.settings,
          alerts: { ...defaultSettings.alerts, ...(stored.settings.alerts ?? {}) },
          approvals: { ...defaultSettings.approvals, ...(stored.settings.approvals ?? {}) },
        });
      }
      if (stored.rides !== undefined) setRides(stored.rides);
      if (stored.quests !== undefined) setQuests(stored.quests);
      if (stored.cashouts !== undefined) setCashouts(stored.cashouts);
      if (stored.destinationModes !== undefined) setDestinationModes(stored.destinationModes);
      if (stored.pitStops !== undefined) setPitStops(stored.pitStops);
      if (stored.driverVerifications !== undefined) {
        setDriverVerifications(stored.driverVerifications);
      }
      if (stored.earningsGoals !== undefined) setEarningsGoals(stored.earningsGoals);
      if (stored.continuousRides !== undefined) setContinuousRidesState(stored.continuousRides);
      auditCounter = Math.max(
        200,
        ...(stored.audit ?? sampleAudit).map((item) => Number(item.id.split("-")[1]) || 0),
      );
    }
    setHydrated(true);
    // Runs once on mount; every later change is persisted by the effect below.
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    const snapshot: PersistedDemo = {
      version: DEMO_STORAGE_VERSION,
      profile,
      drivers,
      partners,
      threads,
      unread,
      vehicles,
      documents,
      faults,
      arrests,
      garageVisits,
      assets,
      fuelLogs,
      driverDocuments,
      verificationDocuments,
      rosterShifts,
      leaveRequests,
      incidents,
      sosAlerts,
      roadReports,
      supportTickets,
      jobCards,
      partOrders,
      expenses,
      hires,
      cashRecords,
      assignments,
      tripProgress,
      checks,
      staff,
      activeRole,
      actingDriverId,
      audit,
      blacklist,
      employment,
      settlements,
      reconciliationRuns,
      settings,
      rides,
      quests,
      cashouts,
      destinationModes,
      pitStops,
      driverVerifications,
      earningsGoals,
      continuousRides,
    };
    writeDemoSnapshot(snapshot);
  }, [
    hydrated,
    profile,
    drivers,
    partners,
    threads,
    unread,
    vehicles,
    documents,
    faults,
    arrests,
    garageVisits,
    assets,
    fuelLogs,
    driverDocuments,
    verificationDocuments,
    rosterShifts,
    leaveRequests,
    incidents,
    sosAlerts,
    roadReports,
    supportTickets,
    jobCards,
    partOrders,
    expenses,
    hires,
    cashRecords,
    assignments,
    tripProgress,
    checks,
    staff,
    activeRole,
    actingDriverId,
    audit,
    blacklist,
    employment,
    settlements,
    reconciliationRuns,
    settings,
    rides,
    quests,
    cashouts,
    destinationModes,
    pitStops,
    driverVerifications,
    earningsGoals,
    continuousRides,
  ]);

  // Advance every live trip on a slow tick so the map keeps moving even when
  // the tracking screen is closed. Progress is persisted with the snapshot.
  useEffect(() => {
    if (!hydrated) return;
    const activeIds = new Set(
      assignments.filter((assignment) => assignment.status === "active").map((item) => item.id),
    );
    if (activeIds.size === 0) return;
    const timer = window.setInterval(() => {
      setTripProgress((current) => {
        const next: Record<string, number> = {};
        for (const id of activeIds) {
          next[id] = Math.min(0.97, (current[id] ?? 0.05) + 0.01);
        }
        return next;
      });
    }, 7000);
    return () => window.clearInterval(timer);
  }, [hydrated, assignments]);

  function saveProfile(value: OwnerProfile) {
    if (!can(activeRole, "settings.manage")) return;
    setProfile(value);
    logAudit("Updated the fleet profile", value.name, `${value.fleet} · ${value.city}`);
  }

  function updateSettings(patch: Partial<AppSettings>): AssignResult {
    if (!can(activeRole, "settings.manage")) {
      return { ok: false, error: deniedMessage("settings.manage") };
    }
    setSettings((current) => ({
      ...current,
      ...patch,
      alerts: { ...current.alerts, ...(patch.alerts ?? {}) },
      approvals: { ...current.approvals, ...(patch.approvals ?? {}) },
    }));
    logAudit(
      "Updated company settings",
      profile.name,
      patch.approvals
        ? `Tier-2 signature at $${patch.approvals.tier2Threshold ?? settings.approvals.tier2Threshold} · ${(patch.approvals.signatureRequired ?? settings.approvals.signatureRequired) ? "on" : "off"}`
        : `${patch.timezone ?? settings.timezone} · alert rules saved`,
    );
    return { ok: true, id: "settings" };
  }

  function requestRideOffer(driverId: string): AssignResult {
    if (!can(activeRole, "dispatch.trip")) {
      return { ok: false, error: deniedMessage("dispatch.trip") };
    }
    const driver = drivers.find((item) => item.id === driverId);
    if (!driver) return { ok: false, error: "Choose a driver first." };
    if (driver.status !== "online") {
      return { ok: false, error: `${driver.name} needs to go online before new ride offers.` };
    }
    const mode = destinationModes.find((item) => item.driverId === driverId);
    const offer = makeRideOffer(driverId, rides, mode);
    setRides((items) => [offer, ...items]);
    logAudit(
      "Sent a ride offer",
      `${offer.id} · ${driver.name}`,
      `${offer.pickup} → ${offer.dropoff} · ${offer.distanceKm.toFixed(1)} km`,
    );
    return { ok: true, id: offer.id };
  }

  function acceptRide(id: string): AssignResult {
    if (!can(activeRole, "dispatch.trip")) {
      return { ok: false, error: deniedMessage("dispatch.trip") };
    }
    const offer = rides.find((item) => item.id === id);
    if (!offer) return { ok: false, error: "That ride offer is no longer available." };
    if (offer.status !== "offered") {
      return { ok: false, error: "That ride has already been accepted or closed." };
    }
    const live = rides.find(
      (item) =>
        item.driverId === offer.driverId &&
        (item.status === "accepted" || item.status === "arrived" || item.status === "active"),
    );
    if (live) {
      return { ok: false, error: `Finish ${live.id} before accepting another ride.` };
    }
    const mode = destinationModes.find((item) => item.driverId === offer.driverId);
    if (mode?.active && mode.destination.trim()) {
      const target = mode.destination.trim().toLowerCase();
      const matches = `${offer.dropoff} ${offer.dropoffDetail}`.toLowerCase().includes(target);
      if (!matches) {
        return {
          ok: false,
          error: `Destination mode is on for ${mode.destination}. This ride drops elsewhere.`,
        };
      }
    }
    setRides((items) =>
      items.map((item) => (item.id === id ? { ...item, status: "accepted" } : item)),
    );
    setPitStops((items) =>
      items.map((item) =>
        item.driverId === offer.driverId && item.active
          ? { ...item, active: false, reason: "", startedAt: "" }
          : item,
      ),
    );
    logAudit(
      "Accepted a ride",
      `${offer.id} · ${offer.riderName}`,
      `${offer.pickup} → ${offer.dropoff} · ${rideGross(offer).toFixed(2)} gross`,
    );
    return { ok: true, id };
  }

  function declineRide(id: string, reason: string): AssignResult {
    if (!can(activeRole, "dispatch.trip")) {
      return { ok: false, error: deniedMessage("dispatch.trip") };
    }
    const offer = rides.find((item) => item.id === id);
    if (!offer) return { ok: false, error: "That ride offer is no longer available." };
    if (offer.status !== "offered") {
      return { ok: false, error: "Only a new offer can be declined." };
    }
    const note = reason.trim() || "Declined by driver";
    setRides((items) =>
      items.map((item) =>
        item.id === id ? { ...item, status: "declined", cancelReason: note } : item,
      ),
    );
    logAudit("Declined a ride", `${offer.id} · ${offer.riderName}`, note);
    return { ok: true, id };
  }

  function arriveRide(id: string): AssignResult {
    if (!can(activeRole, "dispatch.trip")) {
      return { ok: false, error: deniedMessage("dispatch.trip") };
    }
    const offer = rides.find((item) => item.id === id);
    if (!offer) return { ok: false, error: "That ride is no longer available." };
    if (offer.status !== "accepted") {
      return { ok: false, error: "Accept the ride before marking the pickup reached." };
    }
    setRides((items) =>
      items.map((item) => (item.id === id ? { ...item, status: "arrived" } : item)),
    );
    logAudit("Arrived at the pickup", `${offer.id} · ${offer.riderName}`, offer.pickupDetail);
    return { ok: true, id };
  }

  function startRide(id: string, pin: string): AssignResult {
    if (!can(activeRole, "dispatch.trip")) {
      return { ok: false, error: deniedMessage("dispatch.trip") };
    }
    const offer = rides.find((item) => item.id === id);
    if (!offer) return { ok: false, error: "That ride is no longer available." };
    if (offer.status !== "arrived") {
      return { ok: false, error: "Reach the pickup and tap Arrived before starting." };
    }
    if (pin.trim() !== offer.pickupCode) {
      return { ok: false, error: "That pickup PIN does not match the rider's app." };
    }
    setRides((items) =>
      items.map((item) => (item.id === id ? { ...item, status: "active" } : item)),
    );
    logAudit(
      "Started a ride with the rider PIN",
      `${offer.id} · ${offer.riderName}`,
      `${offer.dropoff} · PIN confirmed`,
    );
    return { ok: true, id };
  }

  function completeRide(id: string, stars: number, blockRider: boolean): AssignResult {
    if (!can(activeRole, "dispatch.trip")) {
      return { ok: false, error: deniedMessage("dispatch.trip") };
    }
    const offer = rides.find((item) => item.id === id);
    if (!offer) return { ok: false, error: "That ride is no longer available." };
    if (offer.status !== "active") {
      return { ok: false, error: "Start the ride before completing it." };
    }
    const rating = Math.min(5, Math.max(1, Math.round(stars)));
    const net = rideNet(offer);
    setRides((items) =>
      items.map((item) =>
        item.id === id
          ? {
              ...item,
              status: "completed",
              stars: rating,
              riderBlocked: blockRider,
              completedAt: "Just now",
            }
          : item,
      ),
    );
    setQuests((items) => advanceQuests(items, net));
    const driver = drivers.find((item) => item.id === offer.driverId);
    const mode = destinationModes.find((item) => item.driverId === offer.driverId);
    const pitStop = pitStops.find((item) => item.driverId === offer.driverId);
    const online = driver?.status === "online";
    if (continuousRides[offer.driverId] && online && !pitStop?.active) {
      const next = makeRideOffer(offer.driverId, rides, mode);
      setRides((items) => [next, ...items]);
    }
    logAudit(
      "Completed a ride",
      `${offer.id} · ${offer.riderName}`,
      `${rideGross(offer).toFixed(2)} gross · ${net.toFixed(2)} net · ${rating} star${rating === 1 ? "" : "s"}${blockRider ? " · rider blocked" : ""}`,
    );
    return { ok: true, id };
  }

  function setDestinationMode(
    driverId: string,
    destination: string,
    arriveBy: string,
  ): AssignResult {
    if (!can(activeRole, "dispatch.trip")) {
      return { ok: false, error: deniedMessage("dispatch.trip") };
    }
    const driver = drivers.find((item) => item.id === driverId);
    if (!driver) return { ok: false, error: "Choose a driver first." };
    const place = destination.trim();
    if (!place) return { ok: false, error: "Choose where you are heading." };
    if (!/^\d{2}:\d{2}$/.test(arriveBy)) {
      return { ok: false, error: "Choose a time you need to arrive by." };
    }
    const existing = destinationModes.find((item) => item.driverId === driverId);
    const changing = !existing?.active || existing.destination !== place;
    if (changing && (existing?.usesToday ?? 0) >= 2) {
      return {
        ok: false,
        error: "Destination mode is limited to 2 new destinations a day.",
      };
    }
    const next: DestinationMode = {
      driverId,
      destination: place,
      arriveBy,
      setOn: SAMPLE_TODAY,
      usesToday: changing ? (existing?.usesToday ?? 0) + 1 : (existing?.usesToday ?? 0),
      active: true,
    };
    setDestinationModes((items) => [...items.filter((item) => item.driverId !== driverId), next]);
    logAudit(
      "Turned on destination mode",
      `${driverId} · ${driver.name}`,
      `${place} · arrive by ${arriveBy} · ${next.usesToday}/2 today`,
    );
    return { ok: true, id: driverId };
  }

  function clearDestinationMode(driverId: string): AssignResult {
    if (!can(activeRole, "dispatch.trip")) {
      return { ok: false, error: deniedMessage("dispatch.trip") };
    }
    const existing = destinationModes.find((item) => item.driverId === driverId);
    if (!existing?.active) return { ok: false, error: "Destination mode is not on." };
    setDestinationModes((items) =>
      items.map((item) => (item.driverId === driverId ? { ...item, active: false } : item)),
    );
    logAudit(
      "Turned off destination mode",
      `${driverId} · ${existing.destination}`,
      `Arrive by ${existing.arriveBy}`,
    );
    return { ok: true, id: driverId };
  }

  function setPitStop(driverId: string, active: boolean, reason: string): AssignResult {
    if (!can(activeRole, "dispatch.trip")) {
      return { ok: false, error: deniedMessage("dispatch.trip") };
    }
    const driver = drivers.find((item) => item.id === driverId);
    if (!driver) return { ok: false, error: "Choose a driver first." };
    const note = reason.trim();
    if (active && !note) return { ok: false, error: "Say why you are pausing." };
    const next: PitStop = {
      driverId,
      active,
      reason: active ? note : "",
      startedAt: active ? "Just now" : "",
    };
    setPitStops((items) => [...items.filter((item) => item.driverId !== driverId), next]);
    logAudit(
      active ? "Paused rides for a pit stop" : "Ended a pit stop",
      `${driverId} · ${driver.name}`,
      active ? note : "Taking rides again",
    );
    return { ok: true, id: driverId };
  }

  function requestCashout(driverId: string, amount: number, method: CashoutMethod): AssignResult {
    if (!can(activeRole, "cash.record")) {
      return { ok: false, error: deniedMessage("cash.record") };
    }
    const driver = drivers.find((item) => item.id === driverId);
    if (!driver) return { ok: false, error: "Choose a driver first." };
    if (driver.status === "invited") {
      return { ok: false, error: "That account has not accepted the invitation yet." };
    }
    const pending = cashouts.find(
      (item) => item.driverId === driverId && item.status === "pending",
    );
    if (pending) {
      return { ok: false, error: `${pending.id} is already waiting for approval.` };
    }
    if (!Number.isFinite(amount) || amount <= 0) {
      return { ok: false, error: "Enter an amount above zero." };
    }
    const fee = instantPayFee(amount);
    if (amount <= fee) {
      return {
        ok: false,
        error: `The instant fee is ${fee.toFixed(2)}. Request more than the fee so you receive a payout.`,
      };
    }
    const balance = driverBalance(rides, cashouts, driverId).balance;
    if (amount > balance + 0.001) {
      return {
        ok: false,
        error: `The driver balance is ${balance.toFixed(2)}. Request a smaller cashout.`,
      };
    }
    const highest = Math.max(18, ...cashouts.map((item) => Number(item.id.split("-")[1]) || 0));
    const request: CashoutRequest = {
      id: `PAY-${highest + 1}`,
      driverId,
      amount: roundMoney(amount),
      fee,
      method,
      requestedOn: SAMPLE_TODAY,
      status: "pending",
    };
    setCashouts((items) => [request, ...items]);
    logAudit(
      "Requested an instant cashout",
      `${request.id} · ${driver.name}`,
      `${method} · ${amount.toFixed(2)} · fee ${fee.toFixed(2)} · waits for accounting`,
    );
    return { ok: true, id: request.id };
  }

  function decideCashout(id: string, decision: "paid" | "rejected", note?: string): AssignResult {
    if (!can(activeRole, "cash.bank")) {
      return { ok: false, error: deniedMessage("cash.bank") };
    }
    const request = cashouts.find((item) => item.id === id);
    if (!request) return { ok: false, error: "That cashout no longer exists." };
    if (request.status !== "pending") {
      return { ok: false, error: "That cashout has already been decided." };
    }
    const driver = drivers.find((item) => item.id === request.driverId);
    const clean = note?.trim() ?? "";
    setCashouts((items) =>
      items.map((item) =>
        item.id === id
          ? {
              ...item,
              status: decision,
              decidedBy: `${profile.name} · ${accountRoleLabel[activeRole]}`,
              decidedOn: SAMPLE_TODAY,
              ...(clean ? { note: clean } : {}),
            }
          : item,
      ),
    );
    logAudit(
      decision === "paid" ? "Paid an instant cashout" : "Rejected an instant cashout",
      `${request.id} · ${driver?.name ?? request.driverId}`,
      `${request.method} · ${request.amount.toFixed(2)}${clean ? ` · ${clean}` : ""}`,
    );
    return { ok: true, id };
  }

  function submitDriverVerification(
    driverId: string,
    kind: DriverVerificationKind,
    fileName: string,
    expiresOn: string,
    file?: string,
  ): AssignResult {
    const ownDriver = activeRole === "driver" && driverId === actingDriverId;
    if (!ownDriver && !can(activeRole, "driverdocs.manage")) {
      return { ok: false, error: deniedMessage("driverdocs.manage") };
    }
    const driver = drivers.find((item) => item.id === driverId);
    if (!driver) return { ok: false, error: "Choose a driver first." };
    if (!driverVerificationKinds.includes(kind)) {
      return { ok: false, error: "Choose a verification document." };
    }
    const cleanName = fileName.trim();
    if (!cleanName) return { ok: false, error: "Take a photo or choose a file to upload." };
    if (!/^\d{4}-\d{2}-\d{2}$/.test(expiresOn)) {
      return { ok: false, error: "Add the expiry date on the document." };
    }
    if (Date.parse(`${expiresOn}T00:00:00`) < Date.parse(`${SAMPLE_TODAY}T00:00:00`)) {
      return { ok: false, error: "That document has already expired." };
    }
    const highest = Math.max(
      30,
      ...driverVerifications.map((item) => Number(item.id.split("-")[1]) || 0),
    );
    const record: DriverVerification = {
      id: `KYC-${highest + 1}`,
      driverId,
      kind,
      fileName: cleanName,
      submittedOn: SAMPLE_TODAY,
      expiresOn,
      status: "pending",
      ...(file ? { file } : {}),
    };
    setDriverVerifications((items) => [
      record,
      ...items.filter((item) => !(item.driverId === driverId && item.kind === kind)),
    ]);
    logAudit(
      "Uploaded a driver verification",
      `${driverId} · ${driver.name}`,
      `${kind} · ${cleanName} · waits for review`,
    );
    return { ok: true, id: record.id };
  }

  function decideDriverVerification(
    id: string,
    decision: "verified" | "rejected",
    note?: string,
  ): AssignResult {
    if (!can(activeRole, "driverdocs.manage")) {
      return { ok: false, error: deniedMessage("driverdocs.manage") };
    }
    const record = driverVerifications.find((item) => item.id === id);
    if (!record) return { ok: false, error: "That verification no longer exists." };
    if (record.status !== "pending") {
      return { ok: false, error: "That verification has already been decided." };
    }
    const clean = note?.trim() ?? "";
    if (decision === "rejected" && !clean) {
      return { ok: false, error: "Say what needs fixing before rejecting." };
    }
    setDriverVerifications((items) =>
      items.map((item) =>
        item.id === id
          ? {
              ...item,
              status: decision,
              decidedBy: `${profile.name} · ${accountRoleLabel[activeRole]}`,
              ...(clean ? { note: clean } : {}),
            }
          : item,
      ),
    );
    logAudit(
      decision === "verified" ? "Verified a driver document" : "Rejected a driver document",
      `${record.id} · ${record.driverId}`,
      `${record.kind}${clean ? ` · ${clean}` : ""}`,
    );
    return { ok: true, id };
  }

  function removeDriverVerification(id: string): AssignResult {
    const record = driverVerifications.find((item) => item.id === id);
    if (!record) return { ok: false, error: "That verification no longer exists." };
    const ownDriver = activeRole === "driver" && record.driverId === actingDriverId;
    if (!ownDriver && !can(activeRole, "driverdocs.manage")) {
      return { ok: false, error: deniedMessage("driverdocs.manage") };
    }
    setDriverVerifications((items) => items.filter((item) => item.id !== id));
    logAudit(
      "Removed a driver verification",
      `${record.id} · ${record.driverId}`,
      `${record.kind} · ${record.fileName}`,
    );
    return { ok: true, id };
  }

  function setEarningsGoal(driverId: string, amount: number): AssignResult {
    if (!can(activeRole, "dispatch.trip")) {
      return { ok: false, error: deniedMessage("dispatch.trip") };
    }
    if (!Number.isFinite(amount) || amount <= 0) {
      return { ok: false, error: "Set a daily goal above zero." };
    }
    setEarningsGoals((items) => ({ ...items, [driverId]: roundMoney(amount) }));
    const driver = drivers.find((item) => item.id === driverId);
    logAudit(
      "Set a driver earnings goal",
      `${driverId} · ${driver?.name ?? "Driver"}`,
      `${amount.toFixed(2)} a day`,
    );
    return { ok: true, id: driverId };
  }

  function setContinuousRides(driverId: string, value: boolean): AssignResult {
    if (!can(activeRole, "dispatch.trip")) {
      return { ok: false, error: deniedMessage("dispatch.trip") };
    }
    setContinuousRidesState((items) => ({ ...items, [driverId]: value }));
    const driver = drivers.find((item) => item.id === driverId);
    logAudit(
      value ? "Turned on continuous rides" : "Turned off continuous rides",
      `${driverId} · ${driver?.name ?? "Driver"}`,
      value ? "Next offer is queued after drop-off" : "Manual offers only",
    );
    return { ok: true, id: driverId };
  }

  function logAudit(action: string, target: string, proof: string) {
    auditCounter += 1;
    // Reserve the id before queuing the state update. React can run several
    // queued updaters in one render, and reading the mutable counter inside
    // the updater would give batched entries the same id.
    const id = `AUD-${auditCounter}`;
    const actingDriver =
      activeRole === "driver" ? drivers.find((item) => item.id === actingDriverId) : undefined;
    setAudit((items) => [
      {
        id,
        at: "Just now",
        actor: actingDriver?.name ?? profile.name,
        role: accountRoleLabel[activeRole],
        action,
        target,
        proof,
      },
      ...items,
    ]);
  }

  function submitVerificationDocument(label: string, fileName: string): AssignResult {
    if (!can(activeRole, "settings.manage")) {
      return { ok: false, error: deniedMessage("settings.manage") };
    }
    const match = verificationLabels.find((item) => item === label);
    if (!match) return { ok: false, error: "Unknown verification document." };
    const cleanName = fileName.trim();
    if (!cleanName) return { ok: false, error: "Choose a file to upload." };

    const id = `VER-${match.slice(0, 4).toUpperCase().replace(/\s+/g, "")}`;
    setVerificationDocuments((items) => [
      ...items.filter((item) => item.label !== match),
      { id, label: match, fileName: cleanName, submittedOn: SAMPLE_TODAY },
    ]);
    logAudit("Submitted a fleet verification document", `${profile.fleet} · ${match}`, cleanName);
    return { ok: true, id };
  }

  function removeVerificationDocument(label: string): AssignResult {
    if (!can(activeRole, "settings.manage")) {
      return { ok: false, error: deniedMessage("settings.manage") };
    }
    const existing = verificationDocuments.find((item) => item.label === label);
    if (!existing) return { ok: false, error: "That document is not on file." };
    setVerificationDocuments((items) => items.filter((item) => item.label !== label));
    logAudit(
      "Removed a fleet verification document",
      `${profile.fleet} · ${label}`,
      existing.fileName,
    );
    return { ok: true, id: existing.id };
  }

  function addDriver(input: NewDriver): Driver | null {
    if (!can(activeRole, "drivers.manage")) return null;
    const highest = Math.max(0, ...drivers.map((driver) => Number(driver.id.split("-")[1]) || 0));
    const linkedVehicle = input.vehicleId
      ? vehicles.find((vehicle) => vehicle.id === input.vehicleId)
      : undefined;
    const driver: Driver = {
      id: `DRV-${highest + 1}`,
      ownerId: ownerAccount.id,
      name: input.name,
      phone: input.phone,
      vehicle: linkedVehicle ? linkedVehicle.plate : "No vehicle assigned",
      vehicleId: linkedVehicle?.id ?? null,
      seats: input.seats,
      status: "offline",
      rating: null,
      joined: "Just now",
      ...(input.photo ? { photo: input.photo } : {}),
    };
    setDrivers((items) => [...items, driver]);
    if (linkedVehicle) {
      setVehicles((items) =>
        items.map((vehicle) =>
          vehicle.id === linkedVehicle.id ? { ...vehicle, driverId: driver.id } : vehicle,
        ),
      );
    }
    setEmployment((items) => [
      ...items,
      {
        driverId: driver.id,
        startedOn: "Invitation sent",
        status: "probation",
        vehicles: linkedVehicle
          ? [{ vehicleId: linkedVehicle.id, from: "Invitation sent", days: 0 }]
          : [],
        warnings: [],
      },
    ]);
    logAudit(
      "Created a driver sub-account",
      `${driver.id} · ${driver.name}`,
      linkedVehicle
        ? `Linked to ${ownerAccount.id} · ${linkedVehicle.plate}`
        : `Linked to ${ownerAccount.id}`,
    );
    return driver;
  }

  function updateDriver(id: string, input: DriverUpdate): AssignResult {
    if (!can(activeRole, "drivers.manage")) {
      return { ok: false, error: deniedMessage("drivers.manage") };
    }
    const driver = drivers.find((item) => item.id === id);
    if (!driver) return { ok: false, error: "That driver account no longer exists." };
    const name = input.name.trim();
    if (!name) return { ok: false, error: "Add the driver's name." };
    if (!Number.isFinite(input.seats) || input.seats < 1) {
      return { ok: false, error: "Enter at least one passenger seat." };
    }
    const nextVehicle = input.vehicleId
      ? vehicles.find((vehicle) => vehicle.id === input.vehicleId)
      : undefined;
    if (nextVehicle?.driverId && nextVehicle.driverId !== id) {
      return {
        ok: false,
        error: `${nextVehicle.plate} is linked to another driver. Unlink it there first.`,
      };
    }
    const previousVehicleId = driver.vehicleId;
    setDrivers((items) =>
      items.map((item) =>
        item.id === id
          ? {
              ...item,
              name,
              phone: input.phone.trim() || "Not on file",
              seats: input.seats,
              vehicle: nextVehicle?.plate ?? "No vehicle assigned",
              vehicleId: nextVehicle?.id ?? null,
              photo: input.photo,
            }
          : item,
      ),
    );
    setVehicles((items) =>
      items.map((vehicle) => {
        if (vehicle.id === nextVehicle?.id) return { ...vehicle, driverId: id };
        if (vehicle.driverId === id) return { ...vehicle, driverId: "" };
        return vehicle;
      }),
    );
    if (previousVehicleId !== (nextVehicle?.id ?? null)) {
      setEmployment((items) =>
        items.map((record) =>
          record.driverId !== id
            ? record
            : {
                ...record,
                name,
                vehicles: [
                  ...record.vehicles.map((stint) =>
                    stint.to ? stint : { ...stint, to: SAMPLE_TODAY },
                  ),
                  ...(nextVehicle
                    ? [{ vehicleId: nextVehicle.id, from: SAMPLE_TODAY, days: 0 }]
                    : []),
                ],
              },
        ),
      );
    }
    logAudit(
      "Updated a driver account",
      `${driver.id} · ${name}`,
      `${nextVehicle?.plate ?? "No vehicle"} · ${input.phone.trim() || "No phone"} · ${input.seats} seats`,
    );
    return { ok: true, id };
  }

  function setDriverStatus(id: string, status: DriverStatus) {
    if (!can(activeRole, "driver.status")) return;
    const driver = drivers.find((item) => item.id === id);
    if (!driver || driver.status === "invited") return;
    if (status === "online") {
      const vehicle = vehicles.find((item) => item.driverId === id);
      if (vehicle?.status === "workshop") return;
    }
    setDrivers((items) => items.map((item) => (item.id === id ? { ...item, status } : item)));
  }

  function renewDocument(docId: string, expiresOn: string, photo?: string) {
    if (!can(activeRole, "fleet.manage")) return;
    const doc = documents.find((item) => item.id === docId);
    setDocuments((items) =>
      items.map((item) =>
        item.id === docId ? { ...item, expiresOn, ...(photo ? { photo } : {}) } : item,
      ),
    );
    if (doc) {
      logAudit(
        "Renewed a compliance document",
        `${doc.kind} · ${doc.reference}`,
        photo ? `New expiry ${expiresOn} · photo attached` : `New expiry ${expiresOn}`,
      );
    }
  }

  function addVehicle(input: NewVehicle): AssignResult {
    if (!can(activeRole, "fleet.manage")) {
      return { ok: false, error: deniedMessage("fleet.manage") };
    }
    const plate = input.plate.trim().toUpperCase();
    if (!plate) return { ok: false, error: "Add the number plate." };
    if (vehicles.some((vehicle) => vehicle.plate.toUpperCase() === plate)) {
      return { ok: false, error: `${plate} is already in the fleet.` };
    }
    if (!Number.isFinite(input.seats) || input.seats < 1) {
      return { ok: false, error: "Enter at least one passenger seat." };
    }
    if (!Number.isFinite(input.odometer) || input.odometer < 0) {
      return { ok: false, error: "Enter the current odometer reading." };
    }
    if (!input.trackerExpiresOn) return { ok: false, error: "Choose when the tracker expires." };
    const highest = Math.max(
      0,
      ...vehicles.map((vehicle) => Number(vehicle.id.split("-")[1]) || 0),
    );
    const id = `VH-${highest + 1}`;
    const vehicle: Vehicle = {
      id,
      plate,
      year: input.year,
      colour: input.colour.trim() || "Unspecified",
      seats: input.seats,
      driverId: null,
      odometer: input.odometer,
      status: input.status,
      acquiredOn: input.acquiredOn || SAMPLE_TODAY,
      tracker: {
        id: `TRK-9${String(highest + 1).padStart(3, "0")}`,
        provider: "EcoTrack",
        active: false,
        lastPing: "Not installed",
        expiresOn: input.trackerExpiresOn,
        autoRecharge: false,
        monthlyUsd: input.monthlyUsd,
      },
      service: {
        lastOn: input.acquiredOn || SAMPLE_TODAY,
        lastOdometer: input.odometer,
        intervalKm: 5_000,
        garage: "Not serviced yet",
        cost: 0,
      },
    };
    setVehicles((items) => [vehicle, ...items]);
    const expiry = isoAfter(SAMPLE_TODAY, 365);
    const templates: { kind: ComplianceDocument["kind"]; issuer: string; prefix: string }[] = [
      { kind: "Fitness certificate", issuer: "VID Zimbabwe", prefix: "FIT" },
      { kind: "Vehicle licence", issuer: "ZINARA", prefix: "ZIN" },
      { kind: "Route permit", issuer: "Harare City Council", prefix: "HCC-RP" },
      { kind: "Insurance", issuer: "Old Mutual", prefix: "OM" },
    ];
    setDocuments((items) => [
      ...templates.map((template, index) => ({
        id: `DOC-${201 + items.length + index}`,
        vehicleId: id,
        kind: template.kind,
        reference: `${template.prefix}-${90000 + highest * 7 + index}`,
        issuer: template.issuer,
        expiresOn: expiry,
      })),
      ...items,
    ]);
    logAudit(
      "Added a vehicle to the fleet",
      `${plate} · ${id}`,
      `${input.year} · ${input.seats} seats · ${input.odometer.toLocaleString()} km · documents opened`,
    );
    return { ok: true, id };
  }

  function updateVehicle(id: string, input: VehicleUpdate): AssignResult {
    if (!can(activeRole, "fleet.manage")) {
      return { ok: false, error: deniedMessage("fleet.manage") };
    }
    const vehicle = vehicles.find((item) => item.id === id);
    if (!vehicle) return { ok: false, error: "That vehicle is no longer in the fleet." };
    const plate = input.plate.trim().toUpperCase();
    if (!plate) return { ok: false, error: "Add the number plate." };
    if (vehicles.some((item) => item.id !== id && item.plate.toUpperCase() === plate)) {
      return { ok: false, error: `${plate} is already in the fleet.` };
    }
    if (!Number.isFinite(input.seats) || input.seats < 1) {
      return { ok: false, error: "Enter at least one passenger seat." };
    }
    if (!Number.isFinite(input.odometer) || input.odometer < vehicle.service.lastOdometer) {
      return {
        ok: false,
        error: `The odometer cannot be lower than the last service reading (${vehicle.service.lastOdometer.toLocaleString()} km).`,
      };
    }
    const nextDriver = input.driverId
      ? drivers.find((driver) => driver.id === input.driverId)
      : undefined;
    if (input.driverId && !nextDriver) {
      return { ok: false, error: "That driver no longer exists." };
    }
    if (nextDriver?.id) {
      const otherVehicle = vehicles.find(
        (item) => item.id !== id && item.driverId === nextDriver.id,
      );
      if (otherVehicle) {
        return {
          ok: false,
          error: `${nextDriver.name} is already linked to ${otherVehicle.plate}.`,
        };
      }
    }
    const previousDriverId = vehicle.driverId;
    setVehicles((items) =>
      items.map((item) =>
        item.id === id
          ? {
              ...item,
              plate,
              year: input.year,
              colour: input.colour.trim() || item.colour,
              seats: input.seats,
              odometer: input.odometer,
              status: input.status,
              acquiredOn: input.acquiredOn || item.acquiredOn,
              driverId: input.driverId,
              tracker: {
                ...item.tracker,
                expiresOn: input.trackerExpiresOn || item.tracker.expiresOn,
                monthlyUsd: input.monthlyUsd,
              },
            }
          : item,
      ),
    );
    setDrivers((items) =>
      items.map((driver) => {
        if (driver.id === previousDriverId && driver.id !== input.driverId) {
          return { ...driver, vehicleId: null, vehicle: "No vehicle assigned" };
        }
        if (driver.id === input.driverId) {
          return { ...driver, vehicleId: id, vehicle: plate };
        }
        return driver;
      }),
    );
    logAudit(
      "Updated a vehicle file",
      `${plate} · ${id}`,
      `${input.status} · ${input.seats} seats · driver ${nextDriver?.name ?? "none"}`,
    );
    return { ok: true, id };
  }

  function removeVehicle(id: string): AssignResult {
    if (!can(activeRole, "fleet.manage")) {
      return { ok: false, error: deniedMessage("fleet.manage") };
    }
    const vehicle = vehicles.find((item) => item.id === id);
    if (!vehicle) return { ok: false, error: "That vehicle is no longer in the fleet." };
    if (vehicle.driverId) {
      return {
        ok: false,
        error: `${vehicle.plate} is linked to a driver. Remove the vehicle from the driver first.`,
      };
    }
    const hasHistory =
      assignments.some((item) => item.vehicleId === id) ||
      hires.some((item) => item.vehicleId === id) ||
      expenses.some((item) => item.vehicleId === id) ||
      faults.some((item) => item.vehicleId === id) ||
      garageVisits.some((item) => item.vehicleId === id) ||
      assets.some((item) => item.vehicleId === id) ||
      arrests.some((item) => item.vehicleId === id) ||
      fuelLogs.some((item) => item.vehicleId === id) ||
      checks.some((item) => item.vehicleId === id);
    if (hasHistory) {
      return {
        ok: false,
        error: `${vehicle.plate} has service, fuel, money, or hire history. Keep the file and park the vehicle instead.`,
      };
    }
    setVehicles((items) => items.filter((item) => item.id !== id));
    setDocuments((items) => items.filter((doc) => doc.vehicleId !== id));
    logAudit("Removed a vehicle from the fleet", `${vehicle.plate} · ${id}`, "No history attached");
    return { ok: true, id };
  }

  function logFuel(input: NewFuel): AssignResult {
    if (!can(activeRole, "fleet.manage")) {
      return { ok: false, error: deniedMessage("fleet.manage") };
    }
    const vehicle = vehicles.find((item) => item.id === input.vehicleId);
    if (!vehicle) return { ok: false, error: "That vehicle is no longer in the fleet." };
    if (!Number.isFinite(input.odometer) || input.odometer < vehicle.odometer) {
      return {
        ok: false,
        error: `The odometer cannot be lower than the current ${vehicle.odometer.toLocaleString()} km.`,
      };
    }
    if (!Number.isFinite(input.litres) || input.litres <= 0) {
      return { ok: false, error: "Enter the litres filled." };
    }
    if (!Number.isFinite(input.cost) || input.cost < 0) {
      return { ok: false, error: "Enter a valid fuel cost." };
    }
    if (!input.station.trim()) return { ok: false, error: "Add the filling station." };
    const id = `FUL-${408 + fuelLogs.length}`;
    setFuelLogs((items) => [
      {
        id,
        vehicleId: input.vehicleId,
        date: input.date,
        odometer: input.odometer,
        litres: input.litres,
        cost: input.cost,
        station: input.station.trim(),
        ...(input.receipt ? { receipt: input.receipt, receiptName: input.receiptName } : {}),
      },
      ...items,
    ]);
    setVehicles((items) =>
      items.map((item) =>
        item.id === input.vehicleId
          ? { ...item, odometer: Math.max(item.odometer, input.odometer) }
          : item,
      ),
    );
    setExpenses((items) => [
      {
        id: `EXP-${228 + items.length}`,
        date: input.date,
        vehicleId: input.vehicleId,
        category: "Fuel",
        note: `${input.station.trim()} · ${input.litres} L`,
        amount: input.cost,
        paidFrom: "Company",
        proof: id,
        ...(input.receipt ? { receipt: input.receipt, receiptName: input.receiptName } : {}),
      },
      ...items,
    ]);
    logAudit(
      "Logged fuel",
      `${vehicle.plate} · ${input.litres} L · $${input.cost.toFixed(2)}`,
      `${input.station.trim()} · ${input.odometer.toLocaleString()} km${input.receipt ? " · receipt attached" : ""}`,
    );
    return { ok: true, id };
  }

  function updateOdometer(vehicleId: string, km: number): AssignResult {
    if (!can(activeRole, "fleet.manage")) {
      return { ok: false, error: deniedMessage("fleet.manage") };
    }
    const vehicle = vehicles.find((item) => item.id === vehicleId);
    if (!vehicle) return { ok: false, error: "That vehicle is no longer in the fleet." };
    if (!Number.isFinite(km) || km < vehicle.odometer) {
      return {
        ok: false,
        error: `The odometer cannot go below ${vehicle.odometer.toLocaleString()} km.`,
      };
    }
    setVehicles((items) =>
      items.map((item) => (item.id === vehicleId ? { ...item, odometer: km } : item)),
    );
    logAudit(
      "Updated a vehicle odometer",
      `${vehicle.plate}`,
      `${vehicle.odometer.toLocaleString()} → ${km.toLocaleString()} km`,
    );
    return { ok: true, id: vehicleId };
  }

  function mayManageDriverDocs(driverId: string) {
    return (
      can(activeRole, "driverdocs.manage") ||
      (activeRole === "driver" && driverId === actingDriverId)
    );
  }

  function addDriverDocument(input: NewDriverDocument): AssignResult {
    if (!mayManageDriverDocs(input.driverId)) {
      return { ok: false, error: deniedMessage("driverdocs.manage") };
    }
    const driver = drivers.find((item) => item.id === input.driverId);
    if (!driver) return { ok: false, error: "That driver account no longer exists." };
    const reference = input.reference.trim();
    if (!reference) return { ok: false, error: "Add the document or permit number." };
    if (!input.expiresOn) return { ok: false, error: "Choose the expiry date." };
    const id = `DDOC-${301 + driverDocuments.length}`;
    setDriverDocuments((items) => [
      {
        id,
        driverId: input.driverId,
        kind: input.kind,
        reference,
        issuer: input.issuer.trim() || "Not stated",
        expiresOn: input.expiresOn,
        ...(input.photo ? { photo: input.photo } : {}),
      },
      ...items,
    ]);
    logAudit(
      "Uploaded a driver document",
      `${driver.name} · ${input.kind}`,
      `${reference} · expires ${input.expiresOn}${input.photo ? " · photo attached" : ""}`,
    );
    return { ok: true, id };
  }

  function renewDriverDocument(id: string, expiresOn: string, photo?: string): AssignResult {
    const doc = driverDocuments.find((item) => item.id === id);
    if (!doc) return { ok: false, error: "That document is no longer on file." };
    if (!mayManageDriverDocs(doc.driverId)) {
      return { ok: false, error: deniedMessage("driverdocs.manage") };
    }
    if (!expiresOn) return { ok: false, error: "Choose the new expiry date." };
    setDriverDocuments((items) =>
      items.map((item) =>
        item.id === id ? { ...item, expiresOn, ...(photo ? { photo } : {}) } : item,
      ),
    );
    const driver = drivers.find((item) => item.id === doc.driverId);
    logAudit(
      "Renewed a driver document",
      `${driver?.name ?? doc.driverId} · ${doc.kind}`,
      `${doc.reference} · new expiry ${expiresOn}${photo ? " · photo attached" : ""}`,
    );
    return { ok: true, id };
  }

  function removeDriverDocument(id: string): AssignResult {
    const doc = driverDocuments.find((item) => item.id === id);
    if (!doc) return { ok: false, error: "That document is no longer on file." };
    if (!mayManageDriverDocs(doc.driverId)) {
      return { ok: false, error: deniedMessage("driverdocs.manage") };
    }
    setDriverDocuments((items) => items.filter((item) => item.id !== id));
    const driver = drivers.find((item) => item.id === doc.driverId);
    logAudit(
      "Removed a driver document",
      `${driver?.name ?? doc.driverId} · ${doc.kind}`,
      doc.reference,
    );
    return { ok: true, id };
  }

  function driverName(driverId: string) {
    return drivers.find((driver) => driver.id === driverId)?.name ?? driverId;
  }

  function clockNow() {
    return new Date().toLocaleTimeString("en-GB", {
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
    });
  }

  function scheduleShift(input: NewRosterShift): AssignResult {
    if (!can(activeRole, "roster.manage")) {
      return { ok: false, error: deniedMessage("roster.manage") };
    }
    if (!drivers.some((driver) => driver.id === input.driverId)) {
      return { ok: false, error: "Pick a driver from the fleet." };
    }
    if (!input.date) return { ok: false, error: "Choose the shift date." };
    if (!input.start || !input.end) return { ok: false, error: "Set a start and end time." };
    if (input.end <= input.start) return { ok: false, error: "End time must be after start." };
    const id = `SHF-${501 + rosterShifts.length}`;
    setRosterShifts((items) => [
      ...items,
      {
        id,
        driverId: input.driverId,
        date: input.date,
        start: input.start,
        end: input.end,
        vehicleId: input.vehicleId,
        status: "scheduled",
        ...(input.note?.trim() ? { note: input.note.trim() } : {}),
      },
    ]);
    logAudit(
      "Scheduled a shift",
      driverName(input.driverId),
      `${input.date} · ${input.start}–${input.end}${input.note?.trim() ? ` · ${input.note.trim()}` : ""}`,
    );
    return { ok: true, id };
  }

  function setShiftStatus(id: string, status: RosterStatus): AssignResult {
    if (!can(activeRole, "roster.clock")) {
      return { ok: false, error: deniedMessage("roster.clock") };
    }
    const shift = rosterShifts.find((item) => item.id === id);
    if (!shift) return { ok: false, error: "That shift is no longer on the roster." };
    if (activeRole === "driver" && shift.driverId !== actingDriverId) {
      return { ok: false, error: "You can only clock your own shift." };
    }
    if (status === "missed" && !can(activeRole, "roster.manage")) {
      return { ok: false, error: deniedMessage("roster.manage") };
    }
    if (status === "active" && shift.status !== "scheduled") {
      return { ok: false, error: "Only a scheduled shift can be started." };
    }
    if (status === "completed" && shift.status !== "active") {
      return { ok: false, error: "Clock in before completing the shift." };
    }
    setRosterShifts((items) =>
      items.map((item) =>
        item.id === id
          ? {
              ...item,
              status,
              ...(status === "active" ? { clockIn: clockNow() } : {}),
              ...(status === "completed" ? { clockOut: clockNow() } : {}),
            }
          : item,
      ),
    );
    logAudit(
      status === "active"
        ? "Clocked in for a shift"
        : status === "completed"
          ? "Clocked out and completed a shift"
          : "Marked a shift as missed",
      driverName(shift.driverId),
      `${shift.date} · ${shift.start}–${shift.end}`,
    );
    return { ok: true, id };
  }

  function requestLeave(input: NewLeave): AssignResult {
    if (!can(activeRole, "leave.request")) {
      return { ok: false, error: deniedMessage("leave.request") };
    }
    if (activeRole === "driver" && input.driverId !== actingDriverId) {
      return { ok: false, error: "You can only file leave for your own account." };
    }
    if (!drivers.some((driver) => driver.id === input.driverId)) {
      return { ok: false, error: "Pick a driver from the fleet." };
    }
    if (!input.from || !input.to) return { ok: false, error: "Choose the leave dates." };
    const days = leaveDays(input.from, input.to);
    if (!days) return { ok: false, error: "End date must be on or after the start date." };
    if (!input.reason.trim()) return { ok: false, error: "Add a reason for the leave." };
    const id = `LV-${401 + leaveRequests.length}`;
    setLeaveRequests((items) => [
      {
        id,
        driverId: input.driverId,
        kind: input.kind,
        from: input.from,
        to: input.to,
        days,
        reason: input.reason.trim(),
        status: "pending",
        filedOn: SAMPLE_TODAY,
      },
      ...items,
    ]);
    logAudit(
      "Filed a leave request",
      driverName(input.driverId),
      `${input.kind} · ${days} ${days === 1 ? "day" : "days"} · awaiting owner or manager`,
    );
    return { ok: true, id };
  }

  function decideLeave(id: string, decision: "approved" | "declined", note?: string): AssignResult {
    if (!can(activeRole, "leave.decide")) {
      return { ok: false, error: deniedMessage("leave.decide") };
    }
    const request = leaveRequests.find((item) => item.id === id);
    if (!request) return { ok: false, error: "That leave request is no longer on file." };
    if (request.status !== "pending") {
      return { ok: false, error: "This request has already been decided." };
    }
    const actor = activeRole === "driver" ? driverName(actingDriverId) : profile.name;
    setLeaveRequests((items) =>
      items.map((item) =>
        item.id === id
          ? {
              ...item,
              status: decision,
              decidedBy: actor,
              decidedOn: SAMPLE_TODAY,
              ...(note?.trim() ? { note: note.trim() } : {}),
            }
          : item,
      ),
    );
    logAudit(
      decision === "approved" ? "Approved leave" : "Declined leave",
      driverName(request.driverId),
      `${request.kind} · ${request.days} ${request.days === 1 ? "day" : "days"}${note?.trim() ? ` · ${note.trim()}` : ""}`,
    );
    return { ok: true, id };
  }

  function reportIncident(input: NewIncident): AssignResult {
    if (!can(activeRole, "incidents.report")) {
      return { ok: false, error: deniedMessage("incidents.report") };
    }
    if (activeRole === "driver" && input.driverId !== actingDriverId) {
      return { ok: false, error: "You can only report incidents on your own account." };
    }
    if (!vehicles.some((vehicle) => vehicle.id === input.vehicleId)) {
      return { ok: false, error: "Pick the vehicle involved." };
    }
    if (!input.detail.trim() || input.detail.trim().length < 12) {
      return { ok: false, error: "Describe what happened in a sentence or two." };
    }
    if (!input.location.trim()) return { ok: false, error: "Add where it happened." };
    const id = `INC-${501 + incidents.length}`;
    setIncidents((items) => [
      {
        id,
        driverId: input.driverId,
        vehicleId: input.vehicleId,
        kind: input.kind,
        severity: input.severity,
        occurredOn: input.occurredOn,
        location: input.location.trim(),
        detail: input.detail.trim(),
        reportedBy: driverName(input.driverId),
        status: "open",
        ...(input.policeCase?.trim() ? { policeCase: input.policeCase.trim() } : {}),
        ...(input.photo ? { photo: input.photo } : {}),
      },
      ...items,
    ]);
    logAudit(
      "Reported an incident",
      `${driverName(input.driverId)} · ${input.kind}`,
      `${input.location.trim()} · ${input.severity} severity${input.photo ? " · photo attached" : ""}`,
    );
    return { ok: true, id };
  }

  function acknowledgeIncident(id: string): AssignResult {
    if (!can(activeRole, "incidents.manage")) {
      return { ok: false, error: deniedMessage("incidents.manage") };
    }
    const incident = incidents.find((item) => item.id === id);
    if (!incident) return { ok: false, error: "That incident is no longer on file." };
    if (incident.status !== "open") {
      return { ok: false, error: "Only an open incident can be acknowledged." };
    }
    const actor = activeRole === "driver" ? driverName(actingDriverId) : profile.name;
    setIncidents((items) =>
      items.map((item) =>
        item.id === id ? { ...item, status: "acknowledged", acknowledgedBy: actor } : item,
      ),
    );
    logAudit("Acknowledged an incident", `${incident.kind} · ${incident.id}`, incident.location);
    return { ok: true, id };
  }

  function resolveIncident(id: string, resolution: string): AssignResult {
    if (!can(activeRole, "incidents.manage")) {
      return { ok: false, error: deniedMessage("incidents.manage") };
    }
    const incident = incidents.find((item) => item.id === id);
    if (!incident) return { ok: false, error: "That incident is no longer on file." };
    if (incident.status === "resolved") {
      return { ok: false, error: "This incident is already resolved." };
    }
    if (!resolution.trim()) return { ok: false, error: "Write what closed the incident." };
    setIncidents((items) =>
      items.map((item) =>
        item.id === id
          ? {
              ...item,
              status: "resolved",
              resolution: resolution.trim(),
              resolvedOn: SAMPLE_TODAY,
            }
          : item,
      ),
    );
    logAudit("Resolved an incident", `${incident.kind} · ${incident.id}`, resolution.trim());
    return { ok: true, id };
  }

  function reportRoad(input: NewRoadReport): AssignResult {
    if (!can(activeRole, "incidents.report")) {
      return { ok: false, error: deniedMessage("incidents.report") };
    }
    const area = input.area.trim();
    if (!area) return { ok: false, error: "Choose the area for this road report." };
    if (!Number.isFinite(input.point.lat) || !Number.isFinite(input.point.lng)) {
      return { ok: false, error: "A map position is required for this road report." };
    }
    if (
      !Number.isFinite(input.delayMinutes) ||
      input.delayMinutes < 0 ||
      input.delayMinutes > 120
    ) {
      return { ok: false, error: "Choose a realistic delay between 0 and 120 minutes." };
    }
    const highest = Math.max(
      300,
      ...roadReports.map((report) => Number(report.id.split("-")[1]) || 0),
    );
    const id = `ROAD-${highest + 1}`;
    const actingDriver =
      activeRole === "driver" ? drivers.find((driver) => driver.id === actingDriverId) : undefined;
    const reporterName = actingDriver?.name ?? profile.name;
    setRoadReports((items) => [
      {
        id,
        kind: input.kind,
        area,
        detail: input.detail.trim() || `${roadReportLabels[input.kind]} reported in ${area}.`,
        point: input.point,
        delayMinutes: Math.round(input.delayMinutes),
        driverId: actingDriver?.id ?? null,
        reporterName,
        reportedAt: new Date().toLocaleTimeString("en-GB", {
          hour: "2-digit",
          minute: "2-digit",
        }),
        confirmations: 0,
        status: "active",
      },
      ...items,
    ]);
    logAudit("Posted a road condition report", `${id} · ${area}`, roadReportLabels[input.kind]);
    return { ok: true, id };
  }

  function confirmRoadReport(id: string): AssignResult {
    if (!can(activeRole, "incidents.report")) {
      return { ok: false, error: deniedMessage("incidents.report") };
    }
    const report = roadReports.find((item) => item.id === id);
    if (!report || report.status !== "active") {
      return { ok: false, error: "That road report is no longer active." };
    }
    setRoadReports((items) =>
      items.map((item) =>
        item.id === id ? { ...item, confirmations: item.confirmations + 1 } : item,
      ),
    );
    return { ok: true, id };
  }

  function clearRoadReport(id: string): AssignResult {
    if (!can(activeRole, "incidents.report")) {
      return { ok: false, error: deniedMessage("incidents.report") };
    }
    const report = roadReports.find((item) => item.id === id);
    if (!report || report.status !== "active") {
      return { ok: false, error: "That road report is already clear." };
    }
    setRoadReports((items) =>
      items.map((item) => (item.id === id ? { ...item, status: "cleared" } : item)),
    );
    logAudit("Marked a road report clear", `${id} · ${report.area}`, roadReportLabels[report.kind]);
    return { ok: true, id };
  }

  function raiseSos(input: NewSos): AssignResult {
    if (!can(activeRole, "sos.raise")) {
      return { ok: false, error: deniedMessage("sos.raise") };
    }
    if (input.driverId !== actingDriverId) {
      return { ok: false, error: "You can only raise SOS from your own driver account." };
    }
    if (
      sosAlerts.some((alert) => alert.driverId === input.driverId && alert.status !== "resolved")
    ) {
      return { ok: false, error: "An SOS is already active on this account." };
    }
    const vehicle = vehicles.find((item) => item.driverId === input.driverId);
    const area = sampleLocations.find((item) => item.vehicleId === vehicle?.id)?.area;
    const id = `SOS-${601 + sosAlerts.length}`;
    setSosAlerts((items) => [
      {
        id,
        driverId: input.driverId,
        vehicleId: vehicle?.id ?? "",
        raisedOn: SAMPLE_TODAY,
        raisedAt: clockNow(),
        location: input.location.trim() || area || "Location pending",
        ...(input.note?.trim() ? { note: input.note.trim() } : {}),
        status: "active",
      },
      ...items,
    ]);
    logAudit(
      "Raised an SOS",
      driverName(input.driverId),
      `${input.location.trim() || area || "Location pending"} · dispatch paged`,
    );
    return { ok: true, id };
  }

  function acknowledgeSos(id: string): AssignResult {
    if (!can(activeRole, "sos.respond")) {
      return { ok: false, error: deniedMessage("sos.respond") };
    }
    const alert = sosAlerts.find((item) => item.id === id);
    if (!alert) return { ok: false, error: "That SOS is no longer active." };
    if (alert.status !== "active") {
      return { ok: false, error: "Only an active SOS can be acknowledged." };
    }
    const actor = activeRole === "driver" ? driverName(actingDriverId) : profile.name;
    setSosAlerts((items) =>
      items.map((item) =>
        item.id === id ? { ...item, status: "acknowledged", acknowledgedBy: actor } : item,
      ),
    );
    logAudit("Acknowledged an SOS", driverName(alert.driverId), alert.location);
    return { ok: true, id };
  }

  function resolveSos(id: string, resolution: string): AssignResult {
    if (!can(activeRole, "sos.respond")) {
      return { ok: false, error: deniedMessage("sos.respond") };
    }
    const alert = sosAlerts.find((item) => item.id === id);
    if (!alert) return { ok: false, error: "That SOS is no longer active." };
    if (alert.status === "resolved") {
      return { ok: false, error: "This SOS is already resolved." };
    }
    if (!resolution.trim()) return { ok: false, error: "Write how the SOS was closed." };
    setSosAlerts((items) =>
      items.map((item) =>
        item.id === id
          ? {
              ...item,
              status: "resolved",
              resolution: resolution.trim(),
              resolvedOn: SAMPLE_TODAY,
            }
          : item,
      ),
    );
    logAudit("Resolved an SOS", driverName(alert.driverId), resolution.trim());
    return { ok: true, id };
  }

  function ticketActor() {
    if (activeRole === "driver") return driverName(actingDriverId);
    if (activeRole === "support") return "Support desk";
    return profile.name;
  }

  function createSupportTicket(input: NewSupportTicket): AssignResult {
    if (!can(activeRole, "support.tickets")) {
      return { ok: false, error: deniedMessage("support.tickets") };
    }
    const subject = input.subject.trim();
    const detail = input.detail.trim();
    const requester = input.requester.trim();
    if (subject.length < 4) return { ok: false, error: "Write a short subject for the ticket." };
    if (!requester) return { ok: false, error: "Pick or name who raised the ticket." };
    if (detail.length < 10) {
      return { ok: false, error: "Add enough detail for the next person to act on it." };
    }
    const actor = ticketActor();
    const at = `${SAMPLE_TODAY}T${clockNow()}`;
    const id = nextTicketId(supportTickets);
    setSupportTickets((items) => [
      {
        id,
        subject,
        category: input.category,
        priority: input.priority,
        status: "open",
        requester,
        requesterKind: input.requesterKind,
        ...(input.requesterId ? { requesterId: input.requesterId } : {}),
        channel: input.channel,
        openedOn: SAMPLE_TODAY,
        dueOn: dueOnFor(input.priority),
        assignee: null,
        ...(input.linkedRef?.trim() ? { linkedRef: input.linkedRef.trim() } : {}),
        detail,
        updates: [
          {
            id: `UPD-${id}-1`,
            at,
            by: actor,
            text: `Opened from ${input.channel.toLowerCase()}.`,
            kind: "opened",
          },
        ],
      },
      ...items,
    ]);
    logAudit(
      "Opened a support ticket",
      `${requester} · ${input.category}`,
      `${subject} · ${input.priority} priority`,
    );
    return { ok: true, id };
  }

  function setSupportTicketStatus(id: string, status: TicketStatus): AssignResult {
    if (!can(activeRole, "support.tickets")) {
      return { ok: false, error: deniedMessage("support.tickets") };
    }
    const ticket = supportTickets.find((item) => item.id === id);
    if (!ticket) return { ok: false, error: "That ticket is no longer on file." };
    if (ticket.status === status)
      return { ok: false, error: "The ticket is already in that state." };
    if (ticket.status === "closed" && status !== "open") {
      return { ok: false, error: "A closed ticket can only be reopened." };
    }
    if ((ticket.status === "resolved" || ticket.status === "closed") && status !== "open") {
      return { ok: false, error: "Reopen the ticket before working it again." };
    }
    const actor = ticketActor();
    const at = `${SAMPLE_TODAY}T${clockNow()}`;
    setSupportTickets((items) =>
      items.map((item) =>
        item.id === id
          ? {
              ...item,
              status,
              updates: [
                ...item.updates,
                {
                  id: `UPD-${id}-${item.updates.length + 1}`,
                  at,
                  by: actor,
                  text:
                    status === "open"
                      ? "Reopened the ticket."
                      : `Status set to ${status.replace("_", " ")}.`,
                  kind: "status" as const,
                },
              ],
            }
          : item,
      ),
    );
    logAudit(
      status === "open" ? "Reopened a support ticket" : "Updated a support ticket",
      `${ticket.id} · ${ticket.requester}`,
      `${ticket.subject} · ${status.replace("_", " ")}`,
    );
    return { ok: true, id };
  }

  function addSupportTicketNote(id: string, note: string): AssignResult {
    if (!can(activeRole, "support.tickets")) {
      return { ok: false, error: deniedMessage("support.tickets") };
    }
    const ticket = supportTickets.find((item) => item.id === id);
    if (!ticket) return { ok: false, error: "That ticket is no longer on file." };
    const text = note.trim();
    if (text.length < 3) return { ok: false, error: "Write the update before saving it." };
    const actor = ticketActor();
    const at = `${SAMPLE_TODAY}T${clockNow()}`;
    setSupportTickets((items) =>
      items.map((item) =>
        item.id === id
          ? {
              ...item,
              updates: [
                ...item.updates,
                {
                  id: `UPD-${id}-${item.updates.length + 1}`,
                  at,
                  by: actor,
                  text,
                  kind: "note" as const,
                },
              ],
            }
          : item,
      ),
    );
    logAudit("Updated a support ticket", `${ticket.id} · ${ticket.requester}`, text);
    return { ok: true, id };
  }

  function assignSupportTicket(id: string, assignee: string): AssignResult {
    if (!can(activeRole, "support.tickets")) {
      return { ok: false, error: deniedMessage("support.tickets") };
    }
    const ticket = supportTickets.find((item) => item.id === id);
    if (!ticket) return { ok: false, error: "That ticket is no longer on file." };
    if (ticket.status === "closed") {
      return { ok: false, error: "Reopen the ticket before assigning it." };
    }
    const name = assignee.trim();
    const at = `${SAMPLE_TODAY}T${clockNow()}`;
    const actor = ticketActor();
    setSupportTickets((items) =>
      items.map((item) =>
        item.id === id
          ? {
              ...item,
              assignee: name || null,
              updates: [
                ...item.updates,
                {
                  id: `UPD-${id}-${item.updates.length + 1}`,
                  at,
                  by: actor,
                  text: name ? `Assigned to ${name}.` : "Assignment cleared.",
                  kind: "status" as const,
                },
              ],
            }
          : item,
      ),
    );
    logAudit(
      "Assigned a support ticket",
      `${ticket.id} · ${ticket.requester}`,
      name || "Unassigned",
    );
    return { ok: true, id };
  }

  function logService(input: NewService) {
    if (!can(activeRole, "fleet.manage")) return;
    const vehicle = vehicles.find((item) => item.id === input.vehicleId);
    setVehicles((items) =>
      items.map((item) =>
        item.id === input.vehicleId
          ? {
              ...item,
              odometer: Math.max(item.odometer, input.odometer),
              service: {
                ...item.service,
                lastOn: input.date,
                lastOdometer: input.odometer,
                garage: input.garage,
                cost: input.cost,
              },
            }
          : item,
      ),
    );
    const visitId = `GAR-${544 + garageVisits.length}`;
    setGarageVisits((items) => [
      {
        id: visitId,
        vehicleId: input.vehicleId,
        garage: input.garage,
        date: input.date,
        work: input.note.trim() || "Scheduled service",
        cost: input.cost,
        invoice: `INV-${2302 + items.length}`,
        odometer: input.odometer,
        ...(input.photo ? { photo: input.photo, photoName: input.photoName } : {}),
      },
      ...items,
    ]);
    setExpenses((items) => [
      {
        id: `EXP-${228 + items.length}`,
        date: input.date,
        vehicleId: input.vehicleId,
        category: "Maintenance",
        note: `${input.garage} · ${input.note.trim() || "scheduled service"}`,
        amount: input.cost,
        paidFrom: "Company",
        proof: `SRV-${2302 + items.length}`,
        ...(input.photo ? { receipt: input.photo, receiptName: input.photoName } : {}),
      },
      ...items,
    ]);
    if (vehicle) {
      logAudit(
        "Logged a service",
        `${vehicle.plate} · ${input.odometer.toLocaleString()} km`,
        `${input.garage} · ${input.date}`,
      );
    }
  }

  function addAsset(input: NewAsset) {
    if (!can(activeRole, "fleet.manage")) return;
    const vehicle = vehicles.find((item) => item.id === input.vehicleId);
    const id = `AST-${95 + assets.length}`;
    setAssets((items) => [
      {
        id,
        vehicleId: input.vehicleId,
        kind: input.kind,
        description: input.description,
        fittedOn: input.fittedOn,
        cost: input.cost,
        supplier: input.supplier,
        detail: input.detail,
        ...(input.receipt ? { receipt: input.receipt, receiptName: input.receiptName } : {}),
      },
      ...items,
    ]);
    setExpenses((items) => [
      {
        id: `EXP-${228 + items.length}`,
        date: input.fittedOn,
        vehicleId: input.vehicleId,
        category: input.kind === "Tyres" ? "Tyres" : "Maintenance",
        note: `${input.kind} · ${input.description} · ${input.supplier}`,
        amount: input.cost,
        paidFrom: "Company",
        proof: id,
        ...(input.receipt ? { receipt: input.receipt, receiptName: input.receiptName } : {}),
      },
      ...items,
    ]);
    logAudit(
      "Recorded a vehicle purchase",
      `${vehicle?.plate ?? input.vehicleId} · ${input.kind} · $${input.cost.toFixed(2)}`,
      `${input.description} · ${input.supplier}${input.receipt ? " · proof attached" : ""}`,
    );
  }

  function reportFault(input: NewFault) {
    if (!can(activeRole, "faults.report")) return;
    const vehicle = vehicles.find((item) => item.id === input.vehicleId);
    const fault: Fault = {
      id: `FLT-${312 + faults.length}`,
      vehicleId: input.vehicleId,
      title: input.title,
      severity: input.severity,
      reportedOn: SAMPLE_TODAY,
      status: "open",
      estimate: input.estimate,
    };
    if (input.note.trim()) fault.note = input.note.trim();
    if (input.photo) fault.photo = input.photo;
    setFaults((items) => [fault, ...items]);
    if (vehicle) {
      logAudit(
        "Reported a mechanical fault",
        `${vehicle.plate} · ${input.title}`,
        input.photo ? "Photo attached" : activeRole === "driver" ? "Driver report" : "Owner report",
      );
    }
  }

  function applyTicketFine(record: ArrestRecord) {
    const driver = drivers.find((item) => item.id === record.driverId);
    setExpenses((items) => [
      {
        id: `EXP-${228 + items.length}`,
        date: record.date,
        vehicleId: record.vehicleId,
        category: "Fines",
        note: `${record.authority} · ${record.offence}`,
        amount: record.fine,
        paidFrom: "Company",
        proof: record.reference,
      },
      ...items,
    ]);
    if (driver) {
      const warningCount = employment.reduce((n, entry) => n + entry.warnings.length, 0);
      setEmployment((items) =>
        items.map((entry) =>
          entry.driverId === driver.id
            ? {
                ...entry,
                warnings: [
                  {
                    id: `WRN-${23 + warningCount}`,
                    date: SAMPLE_TODAY,
                    type: record.authority === "ZRP" ? "Conduct" : "Council",
                    detail: `${record.authority} ${record.reference} · ${record.offence}.`,
                    severity: "medium",
                  },
                  ...entry.warnings,
                ],
              }
            : entry,
        ),
      );
    }
  }

  function reportTicket(input: NewTicket) {
    const vehicle = vehicles.find((item) => item.id === input.vehicleId);
    if (!vehicle) return;
    const driver = drivers.find((item) => item.id === vehicle.driverId);
    const needsApproval = activeRole !== "owner" && activeRole !== "manager";
    const record: ArrestRecord = {
      id: `ARR-${14 + arrests.length}`,
      vehicleId: vehicle.id,
      driverId: driver?.id ?? "",
      authority: input.authority,
      date: SAMPLE_TODAY,
      offence: input.offence,
      fine: input.fine,
      status: "outstanding",
      approval: needsApproval ? "pending" : "approved",
      reference: input.reference,
      ...(input.photo ? { photo: input.photo } : {}),
    };
    setArrests((items) => [record, ...items]);
    if (needsApproval) {
      logAudit(
        "Posted a police or council ticket for approval",
        `${vehicle.plate} · ${input.reference}`,
        input.photo
          ? "Ticket photo attached · waiting for owner or manager"
          : "Waiting for owner or manager",
      );
      return;
    }
    applyTicketFine(record);
    logAudit(
      "Recorded a police or council ticket",
      `${vehicle.plate} · ${input.reference}`,
      input.photo ? "Ticket photo attached" : `$${input.fine.toFixed(2)} outstanding`,
    );
  }

  function decideTicket(id: string, decision: "approved" | "declined"): AssignResult {
    if (!can(activeRole, "tickets.decide")) {
      return { ok: false, error: deniedMessage("tickets.decide") };
    }
    const record = arrests.find((item) => item.id === id);
    if (!record) return { ok: false, error: "That ticket is no longer on file." };
    if (record.approval !== "pending") {
      return { ok: false, error: "That ticket was already decided." };
    }
    setArrests((items) =>
      items.map((item) =>
        item.id === id ? { ...item, approval: decision, decidedBy: profile.name } : item,
      ),
    );
    if (decision === "approved") {
      applyTicketFine(record);
    }
    const vehicle = vehicles.find((item) => item.id === record.vehicleId);
    logAudit(
      decision === "approved"
        ? "Approved a police or council ticket"
        : "Declined a police or council ticket",
      `${record.id} · ${vehicle?.plate ?? record.vehicleId}`,
      `${record.reference} · $${record.fine.toFixed(2)}`,
    );
    return { ok: true, id };
  }

  function setFaultStatus(id: string, status: Fault["status"]): AssignResult {
    if (!can(activeRole, "faults.manage")) {
      return { ok: false, error: deniedMessage("faults.manage") };
    }
    const fault = faults.find((item) => item.id === id);
    if (!fault) return { ok: false, error: "That fault is no longer on file." };
    const vehicle = vehicles.find((item) => item.id === fault.vehicleId);
    const assignedDriver = drivers.find((item) => item.id === vehicle?.driverId);
    if (
      status === "in garage" &&
      assignments.some(
        (assignment) => assignment.vehicleId === fault.vehicleId && assignment.status === "active",
      )
    ) {
      return {
        ok: false,
        error: `${vehicle?.plate ?? "This vehicle"} is on an active trip. Complete the trip before sending it to the garage.`,
      };
    }
    const roadStatus = assignedDriver?.status === "online" ? "active" : "idle";
    const anotherInGarage = faults.some(
      (item) => item.id !== id && item.vehicleId === fault.vehicleId && item.status === "in garage",
    );
    const garage = fault.garage ?? vehicle?.service.garage ?? "Fleet garage";

    if (status === "fixed") {
      const cost = fault.cost ?? fault.estimate;
      const visitId = `GAR-${544 + garageVisits.length}`;
      const invoice = `INV-${2302 + garageVisits.length}`;
      setFaults((items) =>
        items.map((item) => (item.id === id ? { ...item, status, cost, garage } : item)),
      );
      if (vehicle) {
        setGarageVisits((items) => [
          {
            id: visitId,
            vehicleId: vehicle.id,
            garage,
            date: SAMPLE_TODAY,
            work: fault.title,
            cost,
            invoice,
            odometer: vehicle.odometer,
          },
          ...items,
        ]);
        setExpenses((items) => [
          {
            id: `EXP-${228 + items.length}`,
            date: SAMPLE_TODAY,
            vehicleId: vehicle.id,
            category: "Maintenance",
            note: `${garage} · ${fault.title}`,
            amount: cost,
            paidFrom: "Company",
            proof: invoice,
          },
          ...items,
        ]);
        setVehicles((items) =>
          items.map((item) =>
            item.id === vehicle.id
              ? {
                  ...item,
                  status: anotherInGarage ? "workshop" : roadStatus,
                }
              : item,
          ),
        );
      }
      logAudit(
        "Closed a mechanical fault",
        `${fault.id} · ${fault.title}`,
        `${garage} · $${cost.toFixed(2)}`,
      );
      return { ok: true, id };
    }

    setFaults((items) =>
      items.map((item) =>
        item.id === id
          ? {
              ...item,
              status,
              ...(status === "in garage" ? { garage } : {}),
            }
          : item,
      ),
    );
    if (vehicle) {
      setVehicles((items) =>
        items.map((item) =>
          item.id === vehicle.id
            ? {
                ...item,
                status:
                  status === "in garage" ? "workshop" : anotherInGarage ? "workshop" : roadStatus,
              }
            : item,
        ),
      );
      if (status === "in garage" && assignedDriver && assignedDriver.status !== "invited") {
        setDrivers((items) =>
          items.map((driver) =>
            driver.id === assignedDriver.id ? { ...driver, status: "offline" } : driver,
          ),
        );
      }
    }
    logAudit(
      status === "in garage" ? "Sent a vehicle to the garage" : "Reopened a fault",
      `${fault.id} · ${fault.title}`,
      garage,
    );
    return { ok: true, id };
  }

  function createJobCard(input: NewJobCard): AssignResult {
    if (!can(activeRole, "fleet.manage")) {
      return { ok: false, error: deniedMessage("fleet.manage") };
    }
    const vehicle = vehicles.find((item) => item.id === input.vehicleId);
    if (!vehicle) return { ok: false, error: "Choose the vehicle this job is for." };
    const title = input.title.trim();
    if (title.length < 4) return { ok: false, error: "Describe the work in a few words." };
    const garage = input.garage.trim();
    if (!garage) return { ok: false, error: "Name the garage or bay doing the work." };
    if (!Number.isFinite(input.estimate) || input.estimate < 0) {
      return { ok: false, error: "Enter the estimated cost." };
    }
    if (!Number.isFinite(input.labourCost) || input.labourCost < 0) {
      return { ok: false, error: "Enter the labour cost." };
    }
    if (input.faultId) {
      const fault = faults.find((item) => item.id === input.faultId);
      if (!fault || fault.vehicleId !== input.vehicleId) {
        return { ok: false, error: "That fault is not on this vehicle." };
      }
    }
    const id = nextJobId(jobCards);
    const driverId = vehicle.driverId;
    setJobCards((items) => [
      {
        id,
        vehicleId: input.vehicleId,
        driverId,
        title,
        detail: input.detail.trim() || "Work to be confirmed at inspection.",
        garage,
        openedOn: SAMPLE_TODAY,
        status: "booked",
        estimate: input.estimate,
        labourCost: input.labourCost,
        mechanic: input.mechanic.trim() || "Fleet mechanic",
        parts: [],
        ...(input.faultId ? { faultId: input.faultId } : {}),
        ...(input.photo ? { photo: input.photo, photoName: input.photoName } : {}),
      },
      ...items,
    ]);
    logAudit(
      "Opened a job card",
      `${id} · ${vehicle.plate}`,
      `${title} · ${garage}${input.faultId ? ` · ${input.faultId}` : ""}`,
    );
    return { ok: true, id };
  }

  function updateJobCard(id: string, input: JobCardUpdate): AssignResult {
    if (!can(activeRole, "fleet.manage")) {
      return { ok: false, error: deniedMessage("fleet.manage") };
    }
    const job = jobCards.find((item) => item.id === id);
    if (!job) return { ok: false, error: "That job card is no longer on file." };
    if (job.status === "collected") {
      return { ok: false, error: "Collected job cards are locked for the record." };
    }
    const title = input.title.trim();
    if (title.length < 4) return { ok: false, error: "Describe the work in a few words." };
    const garage = input.garage.trim();
    if (!garage) return { ok: false, error: "Name the garage or bay doing the work." };
    if (!Number.isFinite(input.estimate) || input.estimate < 0) {
      return { ok: false, error: "Enter the estimated cost." };
    }
    if (!Number.isFinite(input.labourCost) || input.labourCost < 0) {
      return { ok: false, error: "Enter the labour cost." };
    }
    setJobCards((items) =>
      items.map((item) =>
        item.id === id
          ? {
              ...item,
              title,
              detail: input.detail.trim() || "Work to be confirmed at inspection.",
              garage,
              estimate: input.estimate,
              labourCost: input.labourCost,
              mechanic: input.mechanic.trim() || "Fleet mechanic",
              ...(input.photo ? { photo: input.photo, photoName: input.photoName } : {}),
            }
          : item,
      ),
    );
    logAudit("Edited a job card", `${id} · ${job.title}`, garage);
    return { ok: true, id };
  }

  function setJobStatus(id: string, status: JobStatus): AssignResult {
    if (!can(activeRole, "fleet.manage")) {
      return { ok: false, error: deniedMessage("fleet.manage") };
    }
    const job = jobCards.find((item) => item.id === id);
    if (!job) return { ok: false, error: "That job card is no longer on file." };
    const nextStatuses: Record<JobStatus, JobStatus[]> = {
      booked: ["in_bay"],
      in_bay: ["waiting_parts", "done"],
      waiting_parts: ["in_bay", "done"],
      done: ["collected"],
      collected: [],
    };
    if (!nextStatuses[job.status].includes(status)) {
      return {
        ok: false,
        error: `${job.id} is ${job.status.replace("_", " ")} and cannot move straight to ${status.replace("_", " ")}.`,
      };
    }
    const vehicle = vehicles.find((item) => item.id === job.vehicleId);
    const assignedDriver = drivers.find((item) => item.id === vehicle?.driverId);
    const roadStatus = assignedDriver?.status === "online" ? "active" : "idle";

    if (status === "in_bay") {
      if (
        assignments.some(
          (assignment) => assignment.vehicleId === job.vehicleId && assignment.status === "active",
        )
      ) {
        return {
          ok: false,
          error: `${vehicle?.plate ?? "This vehicle"} is on an active trip. Complete the trip before taking it into the bay.`,
        };
      }
      setJobCards((items) => items.map((item) => (item.id === id ? { ...item, status } : item)));
      if (job.faultId) {
        setFaults((items) =>
          items.map((item) =>
            item.id === job.faultId
              ? { ...item, status: "in garage" as const, garage: job.garage }
              : item,
          ),
        );
      }
      if (vehicle) {
        setVehicles((items) =>
          items.map((item) => (item.id === vehicle.id ? { ...item, status: "workshop" } : item)),
        );
        if (assignedDriver && assignedDriver.status !== "invited") {
          setDrivers((items) =>
            items.map((driver) =>
              driver.id === assignedDriver.id ? { ...driver, status: "offline" } : driver,
            ),
          );
        }
      }
      logAudit("Moved a job card into the bay", `${job.id} · ${job.title}`, job.garage);
      return { ok: true, id };
    }

    if (status === "waiting_parts") {
      setJobCards((items) => items.map((item) => (item.id === id ? { ...item, status } : item)));
      logAudit("Set a job card to waiting parts", `${job.id} · ${job.title}`, job.garage);
      return { ok: true, id };
    }

    if (status === "done") {
      const outstanding = jobOutstandingParts(job.id, partOrders);
      if (outstanding.length) {
        return {
          ok: false,
          error: `${job.id} still has ${outstanding.length} parts order${outstanding.length === 1 ? "" : "s"} outstanding. Receive or cancel them before marking the work done.`,
        };
      }
      const total = jobTotal(job);
      const invoice = `INV-${2302 + garageVisits.length}`;
      setJobCards((items) =>
        items.map((item) =>
          item.id === id ? { ...item, status, completedOn: SAMPLE_TODAY, invoice } : item,
        ),
      );
      if (job.faultId) {
        setFaults((items) =>
          items.map((item) =>
            item.id === job.faultId
              ? { ...item, status: "fixed" as const, cost: total, garage: job.garage }
              : item,
          ),
        );
      }
      if (vehicle) {
        setGarageVisits((items) => [
          {
            id: `GAR-${544 + items.length}`,
            vehicleId: vehicle.id,
            garage: job.garage,
            date: SAMPLE_TODAY,
            work: job.title,
            cost: total,
            invoice,
            odometer: vehicle.odometer,
            ...(job.photo ? { photo: job.photo, photoName: job.photoName } : {}),
          },
          ...items,
        ]);
        setExpenses((items) => [
          {
            id: `EXP-${228 + items.length}`,
            date: SAMPLE_TODAY,
            vehicleId: vehicle.id,
            category: "Maintenance",
            note: `${job.garage} · ${job.title} · ${job.id}`,
            amount: total,
            paidFrom: "Company",
            proof: invoice,
            ...(job.photo ? { receipt: job.photo, receiptName: job.photoName } : {}),
          },
          ...items,
        ]);
      }
      logAudit(
        "Completed a job card",
        `${job.id} · ${vehicle?.plate ?? job.vehicleId}`,
        `${job.garage} · $${total.toFixed(2)}`,
      );
      return { ok: true, id };
    }

    const anotherInBay = jobCards.some(
      (item) =>
        item.id !== id &&
        item.vehicleId === job.vehicleId &&
        (item.status === "in_bay" || item.status === "waiting_parts"),
    );
    setJobCards((items) =>
      items.map((item) => (item.id === id ? { ...item, status, collectedOn: SAMPLE_TODAY } : item)),
    );
    if (vehicle) {
      setVehicles((items) =>
        items.map((item) =>
          item.id === vehicle.id
            ? { ...item, status: anotherInBay ? "workshop" : roadStatus }
            : item,
        ),
      );
    }
    logAudit(
      "Collected a vehicle from the workshop",
      `${job.id} · ${vehicle?.plate ?? job.vehicleId}`,
      job.invoice ?? job.garage,
    );
    return { ok: true, id };
  }

  function createPartOrder(input: NewPartOrder): AssignResult {
    if (!can(activeRole, "workshop.parts")) {
      return { ok: false, error: deniedMessage("workshop.parts") };
    }
    const job = jobCards.find((item) => item.id === input.jobId);
    if (!job) return { ok: false, error: "Choose the job card this part is for." };
    if (job.status === "done" || job.status === "collected") {
      return { ok: false, error: "That job is already finished. Open a new job card instead." };
    }
    const supplier = partners.find((item) => item.id === input.supplierId);
    if (!supplier || supplier.kind !== "supplier") {
      return { ok: false, error: "Choose a parts supplier on file." };
    }
    const description = input.description.trim();
    if (description.length < 3) {
      return { ok: false, error: "Name the part you are ordering." };
    }
    if (!Number.isInteger(input.quantity) || input.quantity < 1) {
      return { ok: false, error: "Enter how many units are needed." };
    }
    if (!Number.isFinite(input.unitCost) || input.unitCost < 0) {
      return { ok: false, error: "Enter the unit cost." };
    }
    const id = nextOrderId(partOrders);
    setPartOrders((items) => [
      {
        id,
        jobId: job.id,
        vehicleId: job.vehicleId,
        supplierId: supplier.id,
        supplier: supplier.name,
        description,
        quantity: input.quantity,
        unitCost: input.unitCost,
        status: "requested",
        requestedOn: SAMPLE_TODAY,
        requestedBy: profile.name,
        ...(input.expectedOn ? { expectedOn: input.expectedOn } : {}),
        ...(input.note?.trim() ? { note: input.note.trim() } : {}),
      },
      ...items,
    ]);
    logAudit(
      "Requested a workshop part",
      `${id} · ${supplier.name}`,
      `${input.quantity} × ${description} · $${(input.quantity * input.unitCost).toFixed(2)}`,
    );
    return { ok: true, id };
  }

  function setPartOrderStatus(id: string, status: PartOrderStatus): AssignResult {
    if (!can(activeRole, "workshop.parts")) {
      return { ok: false, error: deniedMessage("workshop.parts") };
    }
    const order = partOrders.find((item) => item.id === id);
    if (!order) return { ok: false, error: "That parts order is no longer on file." };
    const nextStatuses: Record<PartOrderStatus, PartOrderStatus[]> = {
      requested: ["approved", "ordered", "cancelled"],
      approved: ["ordered", "cancelled"],
      ordered: ["received", "cancelled"],
      received: [],
      cancelled: [],
    };
    if (!nextStatuses[order.status].includes(status)) {
      return {
        ok: false,
        error: `${order.id} is ${order.status} and cannot move straight to ${status}.`,
      };
    }
    if (status === "received") {
      const job = jobCards.find((item) => item.id === order.jobId);
      if (!job) return { ok: false, error: "The job card for this order is missing." };
      if (job.status === "collected") {
        return {
          ok: false,
          error: "That job is already collected. Record the cost as an expense.",
        };
      }
      setPartOrders((items) =>
        items.map((item) =>
          item.id === id ? { ...item, status, receivedOn: SAMPLE_TODAY } : item,
        ),
      );
      setJobCards((items) =>
        items.map((item) =>
          item.id === job.id && !item.parts.some((part) => part.orderId === order.id)
            ? {
                ...item,
                parts: [
                  ...item.parts,
                  {
                    id: `JPT-${order.id.replace(/\D/g, "")}`,
                    orderId: order.id,
                    description: order.description,
                    quantity: order.quantity,
                    unitCost: order.unitCost,
                  },
                ],
              }
            : item,
        ),
      );
      logAudit(
        "Received a workshop part",
        `${order.id} · ${job.id}`,
        `${order.quantity} × ${order.description} · $${(order.quantity * order.unitCost).toFixed(2)}`,
      );
      return { ok: true, id };
    }
    setPartOrders((items) => items.map((item) => (item.id === id ? { ...item, status } : item)));
    logAudit(
      status === "cancelled" ? "Cancelled a workshop part order" : "Updated a workshop part order",
      `${order.id} · ${order.supplier}`,
      `${order.description} · ${status}`,
    );
    return { ok: true, id };
  }

  function rechargeTracker(vehicleId: string, expiresOn: string) {
    const vehicle = vehicles.find((item) => item.id === vehicleId);
    setVehicles((items) =>
      items.map((item) =>
        item.id === vehicleId
          ? {
              ...item,
              tracker: {
                ...item.tracker,
                active: true,
                expiresOn,
                lastPing: "Just now",
              },
            }
          : item,
      ),
    );
    if (vehicle) {
      setExpenses((items) => [
        {
          id: `EXP-${228 + items.length}`,
          date: SAMPLE_TODAY,
          vehicleId,
          category: "Tracker",
          note: `${vehicle.tracker.provider} recharge · ${vehicle.tracker.id}`,
          amount: vehicle.tracker.monthlyUsd,
          paidFrom: "EcoCash",
          proof: `EC-${55200 + items.length}`,
        },
        ...items,
      ]);
      logAudit(
        "Recharged a tracker",
        `${vehicle.plate} · ${vehicle.tracker.id}`,
        `EcoCash · expires ${expiresOn}`,
      );
    }
  }

  function setTrackerAutoRecharge(vehicleId: string, value: boolean) {
    const vehicle = vehicles.find((item) => item.id === vehicleId);
    setVehicles((items) =>
      items.map((item) =>
        item.id === vehicleId
          ? { ...item, tracker: { ...item.tracker, autoRecharge: value } }
          : item,
      ),
    );
    if (!vehicle) return "Tracker setting saved.";
    if (!value) {
      logAudit(
        "Disabled tracker auto-recharge",
        `${vehicle.plate} · ${vehicle.tracker.id}`,
        "Expiry alerts stay on",
      );
      return `Auto-recharge off for ${vehicle.plate}. Expiry alerts stay on.`;
    }
    const expired =
      !vehicle.tracker.active ||
      new Date(`${vehicle.tracker.expiresOn}T00:00:00`) < new Date(`${SAMPLE_TODAY}T00:00:00`);
    if (expired) {
      const expiresOn = isoAfter(SAMPLE_TODAY, 30);
      rechargeTracker(vehicleId, expiresOn);
      logAudit(
        "Auto-recharged an expired tracker",
        `${vehicle.plate} · ${vehicle.tracker.id}`,
        `EcoCash · expires ${expiresOn}`,
      );
      return `${vehicle.plate} tracker recharged automatically by EcoCash. Active until ${expiresOn}.`;
    }
    logAudit(
      "Enabled tracker auto-recharge",
      `${vehicle.plate} · ${vehicle.tracker.id}`,
      `EcoCash · renews before ${vehicle.tracker.expiresOn}`,
    );
    return `Auto-recharge on for ${vehicle.plate}. EcoCash will renew it before expiry.`;
  }

  function logExpense(input: NewExpense) {
    if (!can(activeRole, "expenses.manage")) return;
    setExpenses((items) => [
      {
        id: `EXP-${228 + items.length}`,
        date: input.date,
        vehicleId: input.vehicleId,
        category: input.category,
        note: input.note,
        amount: input.amount,
        paidFrom: input.paidFrom,
        proof: `EXP-${228 + items.length}`,
        ...(input.receipt ? { receipt: input.receipt, receiptName: input.receiptName } : {}),
      },
      ...items,
    ]);
    logAudit(
      "Recorded an expense",
      `${input.category} · $${input.amount.toFixed(2)}`,
      input.receipt ? `${input.note} · receipt attached` : input.note,
    );
  }

  function deleteExpense(id: string) {
    if (!can(activeRole, "expenses.manage")) return;
    const expense = expenses.find((item) => item.id === id);
    if (!expense) return;
    setExpenses((items) => items.filter((item) => item.id !== id));
    logAudit(
      "Deleted an expense",
      `${expense.id} · ${expense.category}`,
      `${expense.note} · $${expense.amount.toFixed(2)} removed`,
    );
  }

  function recordCash(input: NewCash) {
    if (!can(activeRole, "cash.record")) return;
    const driver = drivers.find((item) => item.id === input.driverId);
    const id = `CASH-${89 + cashRecords.length}`;
    setCashRecords((items) => [
      {
        id,
        driverId: input.driverId,
        date: SAMPLE_TODAY,
        amount: input.amount,
        source: input.source,
        status: "pending",
        reference: input.note.trim() || `${input.source} · ${SAMPLE_TODAY}`,
        recordedBy: activeRole === "driver" ? "Driver · self" : "Recorded by owner",
        ...(input.photo ? { photo: input.photo, photoName: input.photoName } : {}),
      },
      ...items,
    ]);
    logAudit(
      "Recorded driver cash",
      `${id} · ${driver?.name ?? input.driverId}`,
      input.photo
        ? `$${input.amount.toFixed(2)} · ${input.source} · proof attached`
        : `$${input.amount.toFixed(2)} · ${input.source}`,
    );
  }

  function markCashBanked(id: string): AssignResult {
    if (!can(activeRole, "cash.bank")) {
      return { ok: false, error: deniedMessage("cash.bank") };
    }
    const record = cashRecords.find((item) => item.id === id);
    if (!record) return { ok: false, error: "That hand-in is no longer on file." };
    if (record.status === "banked") {
      return { ok: false, error: "This hand-in is already banked." };
    }
    if (needsTier2(settings.approvals, record.amount)) {
      setCashRecords((items) =>
        items.map((item) => {
          if (item.id !== id) return item;
          const { disputeNote: _cleared, ...rest } = item;
          return {
            ...rest,
            status: "pending",
            tier2Required: true,
            firstApprovedBy: profile.name,
            firstApprovedOn: SAMPLE_TODAY,
          };
        }),
      );
      logAudit(
        "Counted a cash hand-in · Tier-1",
        `${record.id} · $${record.amount.toFixed(2)}`,
        "Waiting for an owner or admin Tier-2 signature",
      );
      return { ok: true, id, held: true };
    }
    setCashRecords((items) =>
      items.map((item) =>
        item.id === id
          ? {
              ...item,
              status: "banked",
              reference: "Settled to company · CBZ",
              confirmedBy: profile.name,
              confirmedOn: SAMPLE_TODAY,
              tier2Required: false,
            }
          : item,
      ),
    );
    logAudit(
      "Marked driver cash banked",
      `${record.id} · $${record.amount.toFixed(2)}`,
      "Company account CBZ •••• 4821",
    );
    return { ok: true, id };
  }

  function confirmCashHandIn(id: string): AssignResult {
    if (!can(activeRole, "cash.bank")) {
      return { ok: false, error: deniedMessage("cash.bank") };
    }
    const record = cashRecords.find((item) => item.id === id);
    if (!record) return { ok: false, error: "That hand-in is no longer on file." };
    if (record.status === "banked") {
      return { ok: false, error: "This hand-in was already confirmed and banked." };
    }
    const tier2 = needsTier2(settings.approvals, record.amount);
    const driver = drivers.find((item) => item.id === record.driverId);
    if (tier2) {
      // Tier-1: count the cash and hold it until an owner or admin signs off.
      setCashRecords((items) =>
        items.map((item) => {
          if (item.id !== id) return item;
          const { disputeNote: _cleared, ...rest } = item;
          return {
            ...rest,
            status: "pending",
            tier2Required: true,
            firstApprovedBy: profile.name,
            firstApprovedOn: SAMPLE_TODAY,
          };
        }),
      );
      logAudit(
        "Counted a cash hand-in · Tier-1",
        `${record.id} · ${driver?.name ?? record.driverId}`,
        `$${record.amount.toFixed(2)} counted · waiting for Tier-2 signature`,
      );
      return { ok: true, id };
    }
    setCashRecords((items) =>
      items.map((item) =>
        item.id === id
          ? {
              ...item,
              status: "banked",
              reference: "Settled to company · CBZ",
              confirmedBy: profile.name,
              confirmedOn: SAMPLE_TODAY,
              tier2Required: false,
            }
          : item,
      ),
    );
    logAudit(
      "Confirmed a driver cash hand-in",
      `${record.id} · ${driver?.name ?? record.driverId}`,
      `$${record.amount.toFixed(2)} counted and banked to CBZ`,
    );
    return { ok: true, id };
  }

  function signOffCashHandIn(id: string, signature: string): AssignResult {
    if (!can(activeRole, "cash.signoff")) {
      return { ok: false, error: deniedMessage("cash.signoff") };
    }
    const record = cashRecords.find((item) => item.id === id);
    if (!record) return { ok: false, error: "That hand-in is no longer on file." };
    if (record.status === "banked") {
      return { ok: false, error: "This hand-in is already signed and banked." };
    }
    if (!record.tier2Required) {
      return { ok: false, error: "This hand-in does not need a Tier-2 signature." };
    }
    if (record.status !== "pending") {
      return { ok: false, error: "Count the hand-in again before signing it off." };
    }
    if (!signatureMatches(signature, profile.name)) {
      return {
        ok: false,
        error: `Type your full name exactly as signed in (${profile.name}) to approve.`,
      };
    }
    setCashRecords((items) =>
      items.map((item) =>
        item.id === id
          ? {
              ...item,
              status: "banked",
              reference: "Settled to company · CBZ",
              confirmedBy: item.firstApprovedBy ?? profile.name,
              confirmedOn: item.firstApprovedOn ?? SAMPLE_TODAY,
              secondApprovedBy: profile.name,
              secondApprovedOn: SAMPLE_TODAY,
              signature: signature.trim(),
            }
          : item,
      ),
    );
    const driver = drivers.find((item) => item.id === record.driverId);
    logAudit(
      "Signed off a Tier-2 cash hand-in",
      `${record.id} · ${driver?.name ?? record.driverId}`,
      `$${record.amount.toFixed(2)} · signed as ${signature.trim()}`,
    );
    return { ok: true, id };
  }

  function disputeCashHandIn(id: string, note: string): AssignResult {
    if (!can(activeRole, "cash.bank")) {
      return { ok: false, error: deniedMessage("cash.bank") };
    }
    const record = cashRecords.find((item) => item.id === id);
    if (!record) return { ok: false, error: "That hand-in is no longer on file." };
    if (record.status === "banked") {
      return { ok: false, error: "This hand-in is already banked and cannot be disputed." };
    }
    if (!note.trim()) {
      return { ok: false, error: "Tell the driver what does not match before disputing." };
    }
    setCashRecords((items) =>
      items.map((item) => {
        if (item.id !== id) return item;
        const {
          secondApprovedBy: _secondApprovedBy,
          secondApprovedOn: _secondApprovedOn,
          signature: _signature,
          ...rest
        } = item;
        return {
          ...rest,
          status: "disputed",
          disputeNote: note.trim(),
          tier2Required: false,
        };
      }),
    );
    const driver = drivers.find((item) => item.id === record.driverId);
    logAudit(
      "Disputed a driver cash hand-in",
      `${record.id} · ${driver?.name ?? record.driverId}`,
      `$${record.amount.toFixed(2)} · ${note.trim()}`,
    );
    return { ok: true, id };
  }

  function bankAllCash() {
    if (!can(activeRole, "cash.bank")) return { count: 0, total: 0, held: 0 };
    const waiting = cashRecords.filter(
      (item) => item.status === "pending" || item.status === "overdue",
    );
    const outstanding = waiting.filter((item) => !awaitingTier2(item));
    const held = waiting.length - outstanding.length;
    if (!outstanding.length) return { count: 0, total: 0, held };
    const total = outstanding.reduce((sum, item) => sum + item.amount, 0);
    setCashRecords((items) =>
      items.map((item) =>
        (item.status === "pending" || item.status === "overdue") && !awaitingTier2(item)
          ? {
              ...item,
              status: "banked",
              reference: "Settled to company · CBZ",
              confirmedBy: profile.name,
              confirmedOn: SAMPLE_TODAY,
            }
          : item,
      ),
    );
    setSettlements((items) => [
      {
        id: `SET-${16 + items.length}`,
        date: SAMPLE_TODAY,
        amount: total,
        destination: "CBZ •••• 4821 · Onny4 taxis",
        status: "settled",
        reference: `Cash deposit · ${outstanding.length} record${outstanding.length === 1 ? "" : "s"}`,
      },
      ...items,
    ]);
    logAudit(
      "Banked all driver cash",
      `${outstanding.length} record${outstanding.length === 1 ? "" : "s"}`,
      `CBZ deposit · $${total.toFixed(2)}${held ? ` · ${held} held for Tier-2` : ""}`,
    );
    return { count: outstanding.length, total, held };
  }

  function runReconciliation(note: string): AssignResult {
    if (!can(activeRole, "ledger.manage")) {
      return { ok: false, error: deniedMessage("ledger.manage") };
    }
    const trimmed = note.trim();
    if (trimmed.length < 4) {
      return { ok: false, error: "Add a short note explaining what was matched." };
    }
    const summary = cashReconciliation({
      trips: sampleTrips,
      cashRecords,
      date: SAMPLE_TODAY,
    });
    const id = nextReconciliationId(reconciliationRuns);
    const run: ReconciliationRun = {
      id,
      date: SAMPLE_TODAY,
      by: profile.name,
      note: trimmed,
      expected: summary.expected,
      counted: summary.counted,
      variance: summary.variance,
      exceptions: summary.exceptions,
      drivers: summary.rows.length,
    };
    setReconciliationRuns((items) => [run, ...items]);
    logAudit(
      "Closed a cash reconciliation",
      `${id} · ${summary.rows.length} driver${summary.rows.length === 1 ? "" : "s"}`,
      `Expected $${summary.expected.toFixed(2)} · counted $${summary.counted.toFixed(2)} · variance $${summary.variance.toFixed(2)}`,
    );
    return { ok: true, id };
  }

  function settleSettlement(id: string): AssignResult {
    if (!can(activeRole, "ledger.manage")) {
      return { ok: false, error: deniedMessage("ledger.manage") };
    }
    const settlement = settlements.find((item) => item.id === id);
    if (!settlement) return { ok: false, error: "That settlement is no longer on file." };
    if (settlement.status === "settled") {
      return { ok: false, error: "This batch is already marked settled." };
    }
    setSettlements((items) =>
      items.map((item) =>
        item.id === id
          ? { ...item, status: "settled", reference: `Matched by ${profile.name}` }
          : item,
      ),
    );
    logAudit(
      "Matched a settlement batch",
      `${id} · ${settlement.destination}`,
      `$${settlement.amount.toFixed(2)} settled`,
    );
    return { ok: true, id };
  }

  function createHire(input: NewHire): AssignResult {
    if (!can(activeRole, "hires.manage")) {
      return { ok: false, error: deniedMessage("hires.manage") };
    }
    const client = input.client.trim();
    const destination = input.destination.trim();
    if (!client) return { ok: false, error: "Add the client or company name." };
    if (!destination) return { ok: false, error: "Add where the hire is going." };
    if (!Number.isFinite(input.days) || input.days < 1) {
      return { ok: false, error: "Enter how many days the hire runs." };
    }
    if (!Number.isFinite(input.price) || input.price <= 0) {
      return { ok: false, error: "Enter what the hire is worth." };
    }
    const highest = Math.max(0, ...hires.map((hire) => Number(hire.id.split("-")[1]) || 0));
    const id = `HIR-${highest + 1}`;
    const clientId =
      input.clientId ?? partners.find((item) => item.kind === "client" && item.name === client)?.id;
    const notes = input.notes?.trim();
    setHires((items) => [
      {
        id,
        vehicleId: null,
        driverId: null,
        client,
        ...(clientId ? { clientId } : {}),
        destination,
        days: input.days,
        startOn: input.startOn || SAMPLE_TODAY,
        price: input.price,
        status: "upcoming",
        ...(notes ? { notes } : {}),
      },
      ...items,
    ]);
    logAudit(
      "Booked a hire",
      `${id} · ${client}`,
      `${destination} · ${input.days} day${input.days === 1 ? "" : "s"} · $${input.price.toFixed(2)}`,
    );
    return { ok: true, id };
  }

  function updateHire(id: string, input: NewHire): AssignResult {
    if (!can(activeRole, "hires.manage")) {
      return { ok: false, error: deniedMessage("hires.manage") };
    }
    const hire = hires.find((item) => item.id === id);
    if (!hire) return { ok: false, error: "That booking no longer exists." };
    if (hire.status !== "upcoming") {
      return {
        ok: false,
        error:
          hire.status === "cancelled"
            ? "Cancelled bookings cannot be edited. Rebook it instead."
            : "Only upcoming bookings can be edited.",
      };
    }
    const client = input.client.trim();
    const destination = input.destination.trim();
    if (!client) return { ok: false, error: "Add the client or company name." };
    if (!destination) return { ok: false, error: "Add where the hire is going." };
    if (!Number.isFinite(input.days) || input.days < 1) {
      return { ok: false, error: "Enter how many days the hire runs." };
    }
    if (!Number.isFinite(input.price) || input.price <= 0) {
      return { ok: false, error: "Enter what the hire is worth." };
    }
    const startOn = input.startOn || hire.startOn;
    const clientId =
      input.clientId ?? partners.find((item) => item.kind === "client" && item.name === client)?.id;
    const notes = input.notes?.trim();
    setHires((items) =>
      items.map((item) => {
        if (item.id !== id) return item;
        const { notes: _previousNotes, clientId: _previousClientId, ...rest } = item;
        return {
          ...rest,
          client,
          destination,
          startOn,
          days: input.days,
          price: input.price,
          ...(clientId ? { clientId } : {}),
          ...(notes ? { notes } : {}),
        };
      }),
    );
    setAssignments((items) =>
      items.map((assignment) =>
        assignment.hireId === id && assignment.status === "assigned"
          ? {
              ...assignment,
              destination,
              days: input.days,
              fare: input.price,
              note: `${client} · ${id}`,
            }
          : assignment,
      ),
    );
    logAudit(
      "Updated a hire",
      `${id} · ${client}`,
      `${destination} · ${input.days} day${input.days === 1 ? "" : "s"} · $${input.price.toFixed(2)}`,
    );
    return { ok: true, id };
  }

  function cancelHire(id: string): AssignResult {
    if (!can(activeRole, "hires.manage")) {
      return { ok: false, error: deniedMessage("hires.manage") };
    }
    const hire = hires.find((item) => item.id === id);
    if (!hire) return { ok: false, error: "That booking no longer exists." };
    if (hire.status === "completed") {
      return { ok: false, error: "Completed hires stay on the record." };
    }
    if (hire.status === "cancelled") return { ok: true, id };
    const linked = assignments.filter(
      (assignment) => assignment.hireId === id && assignment.status !== "completed",
    );
    setHires((items) =>
      items.map((item) =>
        item.id === id ? { ...item, status: "cancelled", driverId: null, vehicleId: null } : item,
      ),
    );
    if (linked.length) {
      const assignmentIds = new Set(linked.map((assignment) => assignment.id));
      const vehicleIds = new Set(linked.map((assignment) => assignment.vehicleId));
      setAssignments((items) =>
        items.map((item) => (assignmentIds.has(item.id) ? { ...item, status: "completed" } : item)),
      );
      setVehicles((items) =>
        items.map((item) =>
          vehicleIds.has(item.id) && item.status !== "workshop"
            ? { ...item, status: "idle" }
            : item,
        ),
      );
    }
    logAudit(
      "Cancelled a hire",
      `${hire.id} · ${hire.client}`,
      `${hire.destination} · $${hire.price.toFixed(2)} released`,
    );
    return { ok: true, id };
  }

  function cancelAssignment(id: string): AssignResult {
    if (!can(activeRole, "dispatch.manage")) {
      return { ok: false, error: deniedMessage("dispatch.manage") };
    }
    const assignment = assignments.find((item) => item.id === id);
    if (!assignment) return { ok: false, error: "That assignment no longer exists." };
    if (assignment.status === "completed") {
      return { ok: false, error: "That assignment is already closed." };
    }
    if (assignment.status === "active") {
      return { ok: false, error: "The trip has started. Complete it instead of cancelling." };
    }
    setAssignments((items) =>
      items.map((item) => (item.id === id ? { ...item, status: "completed" } : item)),
    );
    setVehicles((items) =>
      items.map((item) =>
        item.id === assignment.vehicleId && item.status !== "workshop"
          ? { ...item, status: "idle" }
          : item,
      ),
    );
    if (assignment.hireId) {
      setHires((items) =>
        items.map((hire) =>
          hire.id === assignment.hireId
            ? { ...hire, driverId: null, vehicleId: null, status: "upcoming" }
            : hire,
        ),
      );
    }
    logAudit(
      "Cancelled a scheduled assignment",
      `${assignment.id} · ${assignment.destination}`,
      "Vehicle released · hire back to upcoming",
    );
    return { ok: true, id };
  }

  function assignJob(input: NewAssignment): AssignResult {
    if (!can(activeRole, "dispatch.manage")) {
      return { ok: false, error: deniedMessage("dispatch.manage") };
    }
    const driver = drivers.find((item) => item.id === input.driverId);
    const vehicle = vehicles.find((item) => item.id === input.vehicleId);
    if (!driver) return { ok: false, error: "Choose a driver first." };
    if (driver.status === "invited")
      return { ok: false, error: `${driver.name} has not accepted the invitation yet.` };
    if (!vehicle) return { ok: false, error: "Choose a roadworthy vehicle." };
    if (vehicle.status === "workshop")
      return { ok: false, error: `${vehicle.plate} is in the workshop.` };
    if (vehicle.driverId && vehicle.driverId !== driver.id)
      return { ok: false, error: `${vehicle.plate} is linked to another driver.` };
    const otherVehicle = vehicles.find(
      (item) => item.driverId === driver.id && item.id !== vehicle.id,
    );
    if (otherVehicle) {
      return {
        ok: false,
        error: `${driver.name} is already linked to ${otherVehicle.plate}. Assign that vehicle instead.`,
      };
    }
    if (input.kind === "Street shift" && todayCheckFor(driver.id, checks)?.sobriety !== "pass") {
      return {
        ok: false,
        error: `${driver.name} needs a passing pre-trip check today before a street shift.`,
      };
    }

    const open = assignments.filter((assignment) => assignment.status !== "completed");
    const duplicate =
      open.find(
        (assignment) =>
          assignment.driverId === driver.id &&
          assignment.kind === input.kind &&
          !(input.hireId && assignment.hireId === input.hireId),
      ) ??
      open.find(
        (assignment) =>
          assignment.vehicleId === vehicle.id &&
          assignment.kind === input.kind &&
          !(input.hireId && assignment.hireId === input.hireId),
      );
    if (duplicate) {
      return {
        ok: false,
        error:
          input.kind === "Hire"
            ? "That driver or vehicle already has an open hire."
            : "That driver or vehicle already has an open street shift.",
      };
    }
    if (input.kind === "Street shift") {
      const onTrip = open.find(
        (assignment) =>
          assignment.status === "active" &&
          (assignment.driverId === driver.id || assignment.vehicleId === vehicle.id),
      );
      if (onTrip) {
        return {
          ok: false,
          error: `${driver.name} is on the ${onTrip.kind.toLowerCase()} to ${onTrip.destination}. Complete it before starting a street shift.`,
        };
      }
    }

    const id = `ASG-${74 + assignments.length}`;
    const hireId = input.kind === "Hire" ? (input.hireId ?? `HIR-${35 + hires.length}`) : undefined;
    const active = input.kind === "Street shift";
    setAssignments((items) => [
      {
        id,
        driverId: input.driverId,
        vehicleId: input.vehicleId,
        kind: input.kind,
        destination: input.destination,
        days: input.days,
        fare: input.fare,
        status: active ? "active" : "assigned",
        startedAt: active ? "Just now" : "Scheduled",
        ...(hireId ? { hireId } : {}),
        ...(input.kind === "Hire" && input.client?.trim()
          ? { note: `${input.client.trim()} · ${hireId}` }
          : {}),
      },
      ...items,
    ]);
    setVehicles((items) =>
      items.map((item) =>
        item.id === vehicle.id
          ? { ...item, driverId: driver.id, status: active ? "active" : item.status }
          : item,
      ),
    );
    if (active) {
      setDrivers((items) =>
        items.map((item) =>
          item.id === driver.id
            ? {
                ...item,
                status: "online",
                vehicle: vehicle.plate,
                vehicleId: vehicle.id,
              }
            : item,
        ),
      );
    }
    if (input.kind === "Hire") {
      setHires((items) =>
        input.hireId
          ? items.map((hire) =>
              hire.id === input.hireId
                ? {
                    ...hire,
                    driverId: input.driverId,
                    vehicleId: input.vehicleId,
                    status: hire.status === "cancelled" ? "upcoming" : hire.status,
                  }
                : hire,
            )
          : [
              {
                id: hireId!,
                vehicleId: input.vehicleId,
                driverId: input.driverId,
                client: input.client?.trim() || "Direct booking",
                destination: input.destination,
                days: input.days,
                startOn: SAMPLE_TODAY,
                price: input.fare,
                status: "upcoming",
              },
              ...items,
            ],
      );
    }
    logAudit(
      `Assigned a ${input.kind.toLowerCase()}`,
      `${id} · ${driver.name}`,
      `${input.destination} · $${input.fare.toFixed(2)}`,
    );
    return { ok: true, id };
  }

  function startAssignment(id: string): AssignResult {
    if (!can(activeRole, "dispatch.trip")) {
      return { ok: false, error: deniedMessage("dispatch.trip") };
    }
    const assignment = assignments.find((item) => item.id === id);
    if (!assignment || assignment.status !== "assigned") {
      return { ok: false, error: "That trip is no longer scheduled." };
    }
    const vehicle = vehicles.find((item) => item.id === assignment.vehicleId);
    if (vehicle?.status === "workshop") {
      return { ok: false, error: `${vehicle.plate} is in the workshop — the trip cannot start.` };
    }
    const driver = drivers.find((item) => item.id === assignment.driverId);
    const otherTrip = assignments.find(
      (other) =>
        other.id !== id &&
        other.status === "active" &&
        (other.driverId === assignment.driverId || other.vehicleId === assignment.vehicleId),
    );
    if (otherTrip) {
      return {
        ok: false,
        error: `${driver?.name ?? "The driver"} is still on the trip to ${otherTrip.destination}. Complete it before starting another.`,
      };
    }
    if (todayCheckFor(assignment.driverId, checks)?.sobriety !== "pass") {
      return {
        ok: false,
        error: `${driver?.name ?? "The driver"} needs a passing pre-trip check today before starting.`,
      };
    }
    setAssignments((items) =>
      items.map((item) =>
        item.id === id ? { ...item, status: "active", startedAt: "Just now" } : item,
      ),
    );
    setTripProgress((current) => ({ ...current, [id]: 0.03 }));
    setVehicles((items) =>
      items.map((item) =>
        item.id === assignment.vehicleId
          ? { ...item, driverId: assignment.driverId, status: "active" }
          : item,
      ),
    );
    setDrivers((items) =>
      items.map((driver) =>
        driver.id === assignment.driverId ? { ...driver, status: "online" } : driver,
      ),
    );
    if (assignment.hireId) {
      setHires((items) =>
        items.map((hire) => (hire.id === assignment.hireId ? { ...hire, status: "active" } : hire)),
      );
    }
    logAudit(
      "Started an assignment",
      `${assignment.id} · ${assignment.destination}`,
      "Dispatch record",
    );
    return { ok: true, id };
  }

  function completeAssignment(id: string) {
    if (!can(activeRole, "dispatch.trip")) return;
    const assignment = assignments.find((item) => item.id === id);
    setAssignments((items) =>
      items.map((item) => (item.id === id ? { ...item, status: "completed" } : item)),
    );
    setTripProgress((current) => {
      if (current[id] === undefined) return current;
      const next = { ...current };
      delete next[id];
      return next;
    });
    if (!assignment) return;
    if (assignment.hireId) {
      setHires((items) =>
        items.map((hire) =>
          hire.id === assignment.hireId ? { ...hire, status: "completed" } : hire,
        ),
      );
    }
    setVehicles((items) =>
      items.map((item) => {
        if (item.id !== assignment.vehicleId || item.status === "workshop") return item;
        const stillOnRoad = assignments.some(
          (other) => other.id !== id && other.vehicleId === item.id && other.status === "active",
        );
        return { ...item, status: stillOnRoad ? "active" : "idle" };
      }),
    );
    logAudit(
      "Completed an assignment",
      `${assignment.id} · ${assignment.destination}`,
      "Dispatch record",
    );
  }

  function recordCheck(input: NewCheck) {
    if (!can(activeRole, "checks.record")) return;
    const driver = drivers.find((item) => item.id === input.driverId);
    const id = `CHK-${53 + checks.length}`;
    const test: SobrietyTest = { reading: input.reading, ...input.observations };
    const sobriety = sobrietyVerdict(test);
    const reasonNotes = sobrietyObservations(test);
    if (input.reading >= SOBRIETY_LIMIT)
      reasonNotes.unshift(`reading ${input.reading.toFixed(2)}%`);
    const result = sobriety === "pass" ? "cleared" : "blocked";
    const check: PreTripCheck = {
      id,
      driverId: input.driverId,
      vehicleId: input.vehicleId,
      date: SAMPLE_TODAY,
      time: "Just now",
      sobriety,
      result,
      by: "Onny4 taxis · Owner",
      reading: input.reading,
      walkAround: [...input.walkAround],
      ...(reasonNotes.length ? { observations: reasonNotes } : {}),
    };
    const note = input.note.trim();
    if (note) {
      check.note = note;
    } else if (reasonNotes.length) {
      check.note = `Stood down · ${reasonNotes.join(", ")}`;
    }
    setChecks((items) => [check, ...items]);
    if (sobriety === "pass") {
      setDrivers((items) =>
        items.map((driver) =>
          driver.id === input.driverId ? { ...driver, status: "online" } : driver,
        ),
      );
    } else {
      setDrivers((items) =>
        items.map((driver) =>
          driver.id === input.driverId ? { ...driver, status: "offline" } : driver,
        ),
      );
      setEmployment((items) =>
        items.map((record) =>
          record.driverId === input.driverId
            ? {
                ...record,
                warnings: [
                  {
                    id: `WRN-${23 + record.warnings.length}`,
                    date: SAMPLE_TODAY,
                    type: "Safety",
                    detail: `Failed a pre-trip sobriety check${
                      reasonNotes.length ? ` (${reasonNotes.join(", ")})` : ""
                    } and was stood down.`,
                    severity: "high",
                  },
                  ...record.warnings,
                ],
              }
            : record,
        ),
      );
    }
    logAudit(
      sobriety === "pass"
        ? "Cleared driver after pre-trip check"
        : "Blocked driver after failed sobriety test",
      `${id} · ${driver?.name ?? input.driverId}`,
      sobriety === "pass"
        ? `Sobriety pass · ${input.reading.toFixed(2)}% · walk-around ${input.walkAround.length}/4`
        : `Sobriety fail · ${reasonNotes.join(", ")}`,
    );
  }

  function addStaff(input: NewStaff) {
    if (!can(activeRole, "team.manage")) return;
    const id = `STF-${6 + staff.length}`;
    setStaff((items) => [
      ...items,
      {
        id,
        name: input.name,
        phone: input.phone,
        role: input.role,
        status: "invited",
        lastActive: "Invitation sent",
        scopes: roleScopes[input.role],
        ...(input.photo ? { photo: input.photo } : {}),
      },
    ]);
    logAudit("Invited a staff account", `${id} · ${input.name}`, `${input.role} access`);
  }

  function setStaffRole(id: string, role: StaffRole): AssignResult {
    if (!can(activeRole, "team.manage")) {
      return { ok: false, error: deniedMessage("team.manage") };
    }
    const member = staff.find((item) => item.id === id);
    if (!member) return { ok: false, error: "That staff account no longer exists." };
    if (member.role === role) return { ok: true, id };
    setStaff((items) =>
      items.map((item) => (item.id === id ? { ...item, role, scopes: roleScopes[role] } : item)),
    );
    logAudit(
      "Changed an account role",
      `${id} · ${member.name}`,
      `${accountRoleLabel[member.role]} → ${accountRoleLabel[role]} · ${roleScopes[role].join(", ")}`,
    );
    return { ok: true, id };
  }

  function removeStaff(id: string): AssignResult {
    if (!can(activeRole, "team.manage")) {
      return { ok: false, error: deniedMessage("team.manage") };
    }
    const member = staff.find((item) => item.id === id);
    if (!member) return { ok: false, error: "That staff account no longer exists." };
    setStaff((items) => items.filter((item) => item.id !== id));
    logAudit(
      "Removed a staff account",
      `${id} · ${member.name}`,
      `${accountRoleLabel[member.role]} access revoked`,
    );
    return { ok: true, id };
  }

  function switchRole(role: AccountRole) {
    if (role === activeRole) return;
    const previous = accountRoleLabel[activeRole];
    setActiveRole(role);
    logAudit(
      "Switched active role",
      `${profile.name} · ${accountRoleLabel[role]}`,
      `${previous} → ${accountRoleLabel[role]} · ${accountRoleScopes[role].join(", ")}`,
    );
  }

  function resetDemoData() {
    clearDemoSnapshot();
    setProfile({
      name: ownerAccount.name,
      fleet: ownerAccount.fleet,
      city: ownerAccount.city,
      photo: ownerAccount.photo,
    });
    setDrivers(sampleDrivers);
    setPartners(partnerContacts);
    setThreads(sampleThreads);
    setUnread(sampleUnread);
    setVehicles(sampleVehicles);
    setDocuments(sampleDocuments);
    setFaults(sampleFaults);
    setArrests(sampleArrests);
    setGarageVisits(sampleGarageVisits);
    setAssets(sampleAssets);
    setFuelLogs(sampleFuelLogs);
    setDriverDocuments(sampleDriverDocuments);
    setVerificationDocuments([]);
    setRosterShifts(sampleRosterShifts);
    setLeaveRequests(sampleLeaveRequests);
    setIncidents(sampleIncidents);
    setSosAlerts(sampleSosAlerts);
    setRoadReports(sampleRoadReports);
    setSupportTickets(sampleSupportTickets);
    setJobCards(sampleJobCards);
    setPartOrders(samplePartOrders);
    setExpenses(sampleExpenses);
    setHires(sampleHires);
    setCashRecords(sampleCash);
    setAssignments(sampleAssignments);
    setTripProgress(seedTripProgress(sampleAssignments));
    setChecks(sampleChecks);
    setStaff(sampleStaff);
    setActiveRole("owner");
    setActingDriverId(sampleDrivers[0]?.id ?? "");
    setAudit(sampleAudit);
    setBlacklist(sampleBlacklist);
    setEmployment(sampleEmployment);
    setSettlements(sampleSettlements);
    setReconciliationRuns(sampleReconciliationRuns);
    setSettings(defaultSettings);
    setRides(sampleRideOffers);
    setQuests(sampleQuests);
    setCashouts(sampleCashoutRequests);
    setDestinationModes(sampleDestinationModes);
    setPitStops(samplePitStops);
    setDriverVerifications(sampleDriverVerifications);
    setEarningsGoals(sampleEarningsGoals);
    setContinuousRidesState(defaultContinuousRides);
    auditCounter = 200;
    logAudit("Reset the demo workspace", profile.fleet, "Sample records restored");
  }

  function setActingDriver(id: string) {
    const driver = drivers.find((item) => item.id === id);
    if (!driver) return;
    setActingDriverId(id);
    logAudit(
      "Selected a driver account to preview",
      `${driver.id} · ${driver.name}`,
      `${driver.vehicle} · ${driver.status}`,
    );
  }

  function addPartner(input: NewPartner): ChatContact | null {
    if (!can(activeRole, "partners.manage")) return null;
    const base =
      input.name
        .trim()
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, ".")
        .replace(/^\.+|\.+$/g, "") || "account";
    const taken = new Set(partners.map((partner) => partner.handle));
    let handle = `@${base}`;
    let suffix = 2;
    while (taken.has(handle)) {
      handle = `@${base}.${suffix}`;
      suffix += 1;
    }
    const highest = Math.max(
      5599,
      ...partners.map((partner) => Number(partner.ref.split("-")[1]) || 0),
    );
    const ref = `ACC-${highest + 7}`;
    const note = input.contactNote.trim() || kindLabel[input.kind].toLowerCase();
    const partner: ChatContact = {
      id: ref,
      ref,
      name: input.name.trim(),
      handle,
      kind: input.kind,
      label: `${kindLabel[input.kind]} · ${note}`,
      phone: input.phone.trim() || "No phone added",
      online: false,
      intro: `${note[0]?.toUpperCase() ?? ""}${note.slice(1)} · own sign-in, starter account.`,
      ...(input.photo ? { photo: input.photo } : {}),
    };
    setPartners((items) => [partner, ...items]);
    logAudit(
      "Created a partner account",
      `${ref} · ${partner.name}`,
      `${handle} · ${kindLabel[input.kind]} sign-in`,
    );
    return partner;
  }

  function updatePartner(id: string, input: PartnerUpdate): AssignResult {
    if (!can(activeRole, "partners.manage")) {
      return { ok: false, error: deniedMessage("partners.manage") };
    }
    const partner = partners.find((item) => item.id === id);
    if (!partner) return { ok: false, error: "That account no longer exists." };
    const name = input.name.trim();
    if (!name) return { ok: false, error: "Add the account name." };
    const note = input.contactNote.trim() || kindLabel[input.kind].toLowerCase();
    setPartners((items) =>
      items.map((item) =>
        item.id === id
          ? {
              ...item,
              name,
              kind: input.kind,
              phone: input.phone.trim() || "No phone added",
              label: `${kindLabel[input.kind]} · ${note}`,
              intro: `${note[0]?.toUpperCase() ?? ""}${note.slice(1)} · own sign-in, starter account.`,
              photo: input.photo,
            }
          : item,
      ),
    );
    logAudit(
      "Updated a partner account",
      `${partner.ref} · ${name}`,
      `${partner.handle} · ${kindLabel[input.kind]} sign-in`,
    );
    return { ok: true, id };
  }

  function removePartner(id: string) {
    if (!can(activeRole, "partners.manage")) return;
    const partner = partners.find((item) => item.id === id);
    if (!partner) return;
    setPartners((items) => items.filter((item) => item.id !== id));
    setThreads((items) => {
      const next = { ...items };
      delete next[id];
      return next;
    });
    setUnread((items) => {
      const next = { ...items };
      delete next[id];
      return next;
    });
    logAudit(
      "Removed a partner account",
      `${partner.ref} · ${partner.name}`,
      `${partner.handle} access removed`,
    );
  }

  function recordDeparture(input: NewDeparture) {
    const driver = drivers.find((item) => item.id === input.driverId);
    const endedOn = input.endedOn || SAMPLE_TODAY;
    setEmployment((items) =>
      items.map((record): DriverEmployment => {
        if (record.driverId !== input.driverId) return record;
        const departedName = record.name ?? driver?.name;
        return {
          ...record,
          ...(departedName ? { name: departedName } : {}),
          status: "left",
          endedOn,
          leftReason: input.reason.trim(),
          vehicles: record.vehicles.map((stint) => (stint.to ? stint : { ...stint, to: endedOn })),
        };
      }),
    );
    setAssignments((items) =>
      items.map((assignment) =>
        assignment.driverId === input.driverId && assignment.status !== "completed"
          ? { ...assignment, status: "completed" }
          : assignment,
      ),
    );
    setVehicles((items) =>
      items.map((vehicle) =>
        vehicle.driverId === input.driverId
          ? {
              ...vehicle,
              driverId: "",
              status: vehicle.status === "workshop" ? "workshop" : "idle",
            }
          : vehicle,
      ),
    );
    setDrivers((items) => items.filter((item) => item.id !== input.driverId));
    setActingDriverId((current) =>
      current === input.driverId
        ? (drivers.find((item) => item.id !== input.driverId)?.id ?? "")
        : current,
    );
    logAudit(
      "Closed a driver sub-account",
      `${input.driverId} · ${driver?.name ?? "Driver"}`,
      `${endedOn} · ${input.reason.trim()}`,
    );
  }

  function addBlacklist(input: NewBlacklist) {
    if (!can(activeRole, "blacklist.manage")) return;
    const id = `BLK-${3 + blacklist.length}`;
    setBlacklist((items) => [
      {
        id,
        name: input.name,
        phone: input.phone,
        reason: input.reason,
        addedOn: SAMPLE_TODAY,
        addedBy: `${profile.name} · Owner`,
        incidents: 1,
        status: "blacklisted",
      },
      ...items,
    ]);
    logAudit("Added a driver to the recruitment blacklist", `${id} · ${input.name}`, input.reason);
  }

  function removeBlacklist(id: string) {
    if (!can(activeRole, "blacklist.manage")) return;
    const entry = blacklist.find((item) => item.id === id);
    if (!entry) return;
    setBlacklist((items) => items.filter((item) => item.id !== id));
    logAudit(
      "Removed a recruitment blacklist entry",
      `${id} · ${entry.name}`,
      "Cleared by the owner",
    );
  }

  function sendChat(contactId: string, text: string, image?: string) {
    const clean = text.trim();
    if (!clean && !image) return;
    setThreads((items) => ({
      ...items,
      [contactId]: [
        ...(items[contactId] ?? []),
        {
          id: `MSG-${Date.now()}`,
          text: clean,
          at: "Just now",
          mine: true,
          ...(image ? { image } : {}),
        },
      ],
    }));
    setUnread((items) => ({ ...items, [contactId]: 0 }));
  }

  function markChatRead(contactId: string) {
    setUnread((items) => (items[contactId] ? { ...items, [contactId]: 0 } : items));
  }

  function deleteMessage(contactId: string, messageId: string) {
    const thread = threads[contactId] ?? [];
    const message = thread.find((item) => item.id === messageId);
    if (!message?.mine) return;
    setThreads((items) => ({
      ...items,
      [contactId]: (items[contactId] ?? []).filter((item) => item.id !== messageId),
    }));
    const contact = partners.find((item) => item.id === contactId) ?? null;
    logAudit(
      "Deleted a sent chat message",
      `${contact?.name ?? contactId} · ${messageId}`,
      message.text.slice(0, 48) || "Photo message",
    );
  }

  const autoRechargeRan = useRef(false);
  useEffect(() => {
    if (!hydrated || autoRechargeRan.current) return;
    autoRechargeRan.current = true;
    const today = new Date(`${SAMPLE_TODAY}T00:00:00`);
    vehicles
      .filter(
        (vehicle) =>
          vehicle.tracker.autoRecharge &&
          (!vehicle.tracker.active || new Date(`${vehicle.tracker.expiresOn}T00:00:00`) < today),
      )
      .forEach((vehicle) => rechargeTracker(vehicle.id, isoAfter(SAMPLE_TODAY, 30)));
    // Runs once after hydration so the workspace does not recharge on every render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hydrated]);

  const initials = profile.name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase();

  return (
    <DriverContext.Provider
      value={{
        profile,
        setProfile: saveProfile,
        settings,
        updateSettings,
        rides,
        surgeZones: sampleSurgeZones,
        quests,
        cashouts,
        destinationModes,
        pitStops,
        driverVerifications,
        earningsGoals,
        continuousRides,
        requestRideOffer,
        acceptRide,
        declineRide,
        arriveRide,
        startRide,
        completeRide,
        setDestinationMode,
        clearDestinationMode,
        setPitStop,
        requestCashout,
        decideCashout,
        submitDriverVerification,
        decideDriverVerification,
        removeDriverVerification,
        setEarningsGoal,
        setContinuousRides,
        drivers,
        addDriver,
        updateDriver,
        setDriverStatus,
        recordDeparture,
        partners,
        addPartner,
        updatePartner,
        removePartner,
        threads,
        unread,
        sendChat,
        deleteMessage,
        markChatRead,
        initials,
        vehicles,
        documents,
        faults,
        garageVisits,
        assets,
        fuelLogs,
        driverDocuments,
        verificationDocuments,
        submitVerificationDocument,
        removeVerificationDocument,
        arrests,
        hires,
        expenses,
        cashRecords,
        assignments,
        tripProgress,
        checks,
        staff,
        audit,
        blacklist,
        settlements,
        reconciliationRuns,
        shifts: sampleShifts,
        locations: sampleLocations,
        employment,
        renewDocument,
        addVehicle,
        updateVehicle,
        removeVehicle,
        logFuel,
        updateOdometer,
        addDriverDocument,
        renewDriverDocument,
        removeDriverDocument,
        rosterShifts,
        leaveRequests,
        incidents,
        sosAlerts,
        roadReports,
        reportRoad,
        confirmRoadReport,
        clearRoadReport,
        supportTickets,
        jobCards,
        partOrders,
        createJobCard,
        updateJobCard,
        setJobStatus,
        createPartOrder,
        setPartOrderStatus,
        scheduleShift,
        setShiftStatus,
        requestLeave,
        decideLeave,
        reportIncident,
        acknowledgeIncident,
        resolveIncident,
        raiseSos,
        acknowledgeSos,
        resolveSos,
        createSupportTicket,
        setSupportTicketStatus,
        addSupportTicketNote,
        assignSupportTicket,
        logService,
        addAsset,
        reportFault,
        reportTicket,
        decideTicket,
        setFaultStatus,
        rechargeTracker,
        setTrackerAutoRecharge,
        logExpense,
        deleteExpense,
        recordCash,
        markCashBanked,
        confirmCashHandIn,
        signOffCashHandIn,
        disputeCashHandIn,
        bankAllCash,
        runReconciliation,
        settleSettlement,
        assignJob,
        createHire,
        updateHire,
        cancelHire,
        cancelAssignment,
        startAssignment,
        completeAssignment,
        recordCheck,
        addStaff,
        setStaffRole,
        removeStaff,
        activeRole,
        switchRole,
        resetDemoData,
        actingDriverId,
        driver: drivers.find((item) => item.id === actingDriverId) ?? drivers[0] ?? null,
        setActingDriver,
        addBlacklist,
        removeBlacklist,
      }}
    >
      {children}
    </DriverContext.Provider>
  );
}

export function useDriverState() {
  const state = useContext(DriverContext);
  if (!state) throw new Error("Driver state provider is missing");
  return state;
}
