import { SAMPLE_TODAY } from "@/lib/fleet-sample";
import { destinations, longHaulDestinations } from "@/lib/driver-sample";

/**
 * Deterministic ride-hailing model for the Onny4 taxis demo.
 *
 * Every value here is local sample data. Fares, commission, surge, quests and
 * cashouts are pure calculations so the driver app, dispatch board and
 * accounting approvals all read the same numbers.
 */

export const RIDE_COMMISSION_RATE = 0.18;
export const INSTANT_PAY_FEE_RATE = 0.015;
export const INSTANT_PAY_MIN_FEE = 0.5;
export const MAX_DESTINATION_SETS_PER_DAY = 2;

export type RideStatus =
  "offered" | "accepted" | "arrived" | "active" | "completed" | "declined" | "cancelled";

export type PaymentMethod = "Cash" | "Wallet" | "Card" | "Mobile money";

export type RideOffer = {
  id: string;
  driverId: string;
  riderName: string;
  riderRating: number | null;
  riderTrips: number;
  pickup: string;
  pickupDetail: string;
  dropoff: string;
  dropoffDetail: string;
  distanceKm: number;
  minutes: number;
  pickupKm: number;
  fare: number;
  surge: number;
  payment: PaymentMethod;
  requestedAt: string;
  status: RideStatus;
  pickupCode: string;
  note?: string;
  stars?: number;
  riderBlocked?: boolean;
  cancelReason?: string;
  completedAt?: string;
};

export type SurgeDemand = "steady" | "busy" | "peak";

export type SurgeZone = {
  id: string;
  name: string;
  demand: SurgeDemand;
  multiplier: number;
  note: string;
  lat: number;
  lng: number;
  radiusKm: number;
};

export type RideQuest = {
  id: string;
  title: string;
  detail: string;
  target: number;
  progress: number;
  unit: "rides" | "usd";
  reward: number;
  endsOn: string;
};

export type DestinationMode = {
  driverId: string;
  destination: string;
  arriveBy: string;
  setOn: string;
  usesToday: number;
  active: boolean;
};

export type PitStop = {
  driverId: string;
  active: boolean;
  reason: string;
  startedAt: string;
};

export type DriverVerificationKind =
  | "Zimbabwe national ID"
  | "Driver's licence"
  | "Police clearance"
  | "Medical certificate"
  | "Defensive driving certificate"
  | "Proof of residence"
  | "Vehicle registration"
  | "ZINARA licence"
  | "Insurance certificate";

export const driverVerificationKinds: DriverVerificationKind[] = [
  "Zimbabwe national ID",
  "Driver's licence",
  "Police clearance",
  "Medical certificate",
  "Defensive driving certificate",
  "Proof of residence",
  "Vehicle registration",
  "ZINARA licence",
  "Insurance certificate",
];

export type VerificationStatus = "pending" | "verified" | "rejected";

export type DriverVerification = {
  id: string;
  driverId: string;
  kind: DriverVerificationKind;
  fileName: string;
  file?: string;
  submittedOn: string;
  expiresOn: string;
  status: VerificationStatus;
  note?: string;
  decidedBy?: string;
};

export const sampleDriverVerifications: DriverVerification[] = [
  {
    id: "KYC-31",
    driverId: "DRV-10",
    kind: "Zimbabwe national ID",
    fileName: "tatenda-national-id.jpg",
    submittedOn: SAMPLE_TODAY,
    expiresOn: "2031-04-18",
    status: "verified",
    decidedBy: "Nyasha Dube · Accounting",
  },
  {
    id: "KYC-32",
    driverId: "DRV-10",
    kind: "Driver's licence",
    fileName: "tatenda-class-4-licence.pdf",
    submittedOn: SAMPLE_TODAY,
    expiresOn: "2028-09-02",
    status: "pending",
  },
  {
    id: "KYC-33",
    driverId: "DRV-10",
    kind: "Police clearance",
    fileName: "zrp-clearance-2026.pdf",
    submittedOn: SAMPLE_TODAY,
    expiresOn: "2027-02-14",
    status: "pending",
  },
];

export type CashoutStatus = "pending" | "paid" | "rejected";

export type CashoutMethod = "EcoCash" | "Bank transfer";

export type CashoutRequest = {
  id: string;
  driverId: string;
  amount: number;
  fee: number;
  method: CashoutMethod;
  requestedOn: string;
  status: CashoutStatus;
  decidedBy?: string;
  decidedOn?: string;
  note?: string;
};

export const sampleSurgeZones: SurgeZone[] = [
  {
    id: "SZ-01",
    name: "CBD",
    demand: "peak",
    multiplier: 1.8,
    note: "Office rush · 17:00–18:30",
    lat: -17.8292,
    lng: 31.0522,
    radiusKm: 1.3,
  },
  {
    id: "SZ-02",
    name: "Borrowdale",
    demand: "busy",
    multiplier: 1.5,
    note: "Sam Levy's pickups",
    lat: -17.7686,
    lng: 31.0848,
    radiusKm: 1.6,
  },
  {
    id: "SZ-03",
    name: "Avondale",
    demand: "busy",
    multiplier: 1.4,
    note: "Dinner crowd from 18:00",
    lat: -17.8005,
    lng: 31.0385,
    radiusKm: 1.2,
  },
  {
    id: "SZ-04",
    name: "Mount Pleasant",
    demand: "busy",
    multiplier: 1.35,
    note: "University commute",
    lat: -17.7567,
    lng: 31.0475,
    radiusKm: 1.5,
  },
  {
    id: "SZ-05",
    name: "Eastlea",
    demand: "steady",
    multiplier: 1.2,
    note: "Steady evening demand",
    lat: -17.8227,
    lng: 31.073,
    radiusKm: 1.1,
  },
  {
    id: "SZ-06",
    name: "Msasa",
    demand: "peak",
    multiplier: 1.6,
    note: "Industrial shift change",
    lat: -17.843,
    lng: 31.118,
    radiusKm: 1.4,
  },
];

export const sampleRideOffers: RideOffer[] = [
  {
    id: "OFF-302",
    driverId: "DRV-10",
    riderName: "Tariro M.",
    riderRating: 4.9,
    riderTrips: 214,
    pickup: "Eastgate Mall · Robert Mugabe Rd",
    pickupDetail: "Eastgate taxi rank, bay 4, next to the pharmacy",
    dropoff: "Borrowdale · Sam Levy's Village",
    dropoffDetail: "Main entrance, gate 2, by the information desk",
    distanceKm: 12.4,
    minutes: 26,
    pickupKm: 0.8,
    fare: 9.5,
    surge: 1.5,
    payment: "Cash",
    requestedAt: "Just now",
    status: "offered",
    pickupCode: "4821",
    note: "2 passengers · 1 small bag",
  },
  {
    id: "OFF-301",
    driverId: "DRV-10",
    riderName: "Kudzai N.",
    riderRating: 4.7,
    riderTrips: 96,
    pickup: "Joina City · Julius Nyerere Way",
    pickupDetail: "Joina City taxi pick-up lane, outside entrance B",
    dropoff: "Avondale · King George Rd",
    dropoffDetail: "Number 42, green durawall, ring the bell",
    distanceKm: 6.2,
    minutes: 14,
    pickupKm: 2.1,
    fare: 5.4,
    surge: 1.2,
    payment: "Wallet",
    requestedAt: "1 min ago",
    status: "offered",
    pickupCode: "7315",
  },
  {
    id: "OFF-303",
    driverId: "DRV-11",
    riderName: "Rudo C.",
    riderRating: 4.8,
    riderTrips: 138,
    pickup: "Arundel Office Park · Mount Pleasant",
    pickupDetail: "Reception car park, visitor bay",
    dropoff: "CBD · Nssa Centre",
    dropoffDetail: "Nssa Centre main entrance",
    distanceKm: 8.8,
    minutes: 19,
    pickupKm: 1.4,
    fare: 6.8,
    surge: 1.35,
    payment: "Card",
    requestedAt: "2 min ago",
    status: "offered",
    pickupCode: "9064",
  },
  {
    id: "RIDE-299",
    driverId: "DRV-10",
    riderName: "Nyasha D.",
    riderRating: 5,
    riderTrips: 301,
    pickup: "Avondale Shops",
    pickupDetail: "Taxi rank",
    dropoff: "Mount Pleasant Heights",
    dropoffDetail: "Gate 7",
    distanceKm: 8.2,
    minutes: 18,
    pickupKm: 1,
    fare: 8,
    surge: 1.2,
    payment: "Wallet",
    requestedAt: "14:18",
    status: "completed",
    pickupCode: "1180",
    stars: 5,
    completedAt: "14:36",
  },
  {
    id: "RIDE-298",
    driverId: "DRV-10",
    riderName: "Farai T.",
    riderRating: 4.6,
    riderTrips: 52,
    pickup: "Eastlea Shops",
    pickupDetail: "Opposite the bakery",
    dropoff: "Avondale · 2nd Street",
    dropoffDetail: "Number 18",
    distanceKm: 6.4,
    minutes: 15,
    pickupKm: 0.6,
    fare: 6.5,
    surge: 1,
    payment: "Cash",
    requestedAt: "10:35",
    status: "completed",
    pickupCode: "2255",
    stars: 4,
    completedAt: "10:50",
  },
  {
    id: "RIDE-297",
    driverId: "DRV-10",
    riderName: "Chipo R.",
    riderRating: 4.9,
    riderTrips: 187,
    pickup: "CBD · Copacabana",
    pickupDetail: "Kaguvi Street rank",
    dropoff: "Msasa · Willowvale",
    dropoffDetail: "Industrial park gate 3",
    distanceKm: 11.2,
    minutes: 24,
    pickupKm: 1.2,
    fare: 5,
    surge: 1.4,
    payment: "Mobile money",
    requestedAt: "08:12",
    status: "completed",
    pickupCode: "6402",
    stars: 5,
    completedAt: "08:36",
  },
  {
    id: "RIDE-296",
    driverId: "DRV-10",
    riderName: "Simba K.",
    riderRating: 4.2,
    riderTrips: 14,
    pickup: "Borrowdale · Sam Levy's",
    pickupDetail: "Pickup zone",
    dropoff: "CBD · First Street",
    dropoffDetail: "First Street Mall",
    distanceKm: 13.1,
    minutes: 28,
    pickupKm: 3.4,
    fare: 8.2,
    surge: 1.1,
    payment: "Cash",
    requestedAt: "Yesterday",
    status: "declined",
    pickupCode: "0000",
    cancelReason: "Pickup too far away",
  },
  {
    id: "RIDE-295",
    driverId: "DRV-10",
    riderName: "Anonymous rider",
    riderRating: 3.1,
    riderTrips: 6,
    pickup: "Mbare · Matapi",
    pickupDetail: "Matapi flats",
    dropoff: "CBD · Fourth Street",
    dropoffDetail: "Fourth Street bus terminus",
    distanceKm: 4.8,
    minutes: 12,
    pickupKm: 5.6,
    fare: 4.2,
    surge: 1,
    payment: "Cash",
    requestedAt: "Yesterday",
    status: "cancelled",
    pickupCode: "0000",
    cancelReason: "Rider did not show",
  },
];

export const sampleQuests: RideQuest[] = [
  {
    id: "QST-11",
    title: "Morning rush",
    detail: "Complete 6 rides before 10:00",
    target: 6,
    progress: 3,
    unit: "rides",
    reward: 8,
    endsOn: SAMPLE_TODAY,
  },
  {
    id: "QST-12",
    title: "Weekend streak",
    detail: "Earn $120 in fares this week",
    target: 120,
    progress: 23.1,
    unit: "usd",
    reward: 20,
    endsOn: SAMPLE_TODAY,
  },
];

export const sampleCashoutRequests: CashoutRequest[] = [
  {
    id: "PAY-18",
    driverId: "DRV-10",
    amount: 6,
    fee: 0.5,
    method: "EcoCash",
    requestedOn: "2026-11-12",
    status: "paid",
    decidedBy: "Nyasha Dube · Accounting",
    decidedOn: "2026-11-12",
    note: "Paid to •••• 4412",
  },
  {
    id: "PAY-19",
    driverId: "DRV-11",
    amount: 12.5,
    fee: 0.5,
    method: "Bank transfer",
    requestedOn: SAMPLE_TODAY,
    status: "pending",
  },
];

export const sampleDestinationModes: DestinationMode[] = [
  {
    driverId: "DRV-10",
    destination: "Borrowdale",
    arriveBy: "18:30",
    setOn: SAMPLE_TODAY,
    usesToday: 1,
    active: false,
  },
];

export const samplePitStops: PitStop[] = [
  {
    driverId: "DRV-10",
    active: false,
    reason: "",
    startedAt: "",
  },
];

export const sampleEarningsGoals: Record<string, number> = {
  "DRV-10": 70,
  "DRV-11": 55,
  "DRV-12": 45,
};

export const defaultContinuousRides: Record<string, boolean> = {
  "DRV-10": true,
};

export function roundMoney(value: number) {
  const rounded = Math.round(value * 100) / 100;
  return Object.is(rounded, -0) ? 0 : rounded;
}

export function rideGross(ride: Pick<RideOffer, "fare" | "surge">) {
  return roundMoney(ride.fare * ride.surge);
}

export function rideCommission(ride: Pick<RideOffer, "fare" | "surge">) {
  return roundMoney(rideGross(ride) * RIDE_COMMISSION_RATE);
}

export function rideNet(ride: Pick<RideOffer, "fare" | "surge">) {
  return roundMoney(rideGross(ride) - rideCommission(ride));
}

export function instantPayFee(amount: number) {
  return roundMoney(Math.max(INSTANT_PAY_MIN_FEE, amount * INSTANT_PAY_FEE_RATE));
}

export function completedRidesFor(driverId: string, rides: RideOffer[] = sampleRideOffers) {
  return rides.filter((ride) => ride.driverId === driverId && ride.status === "completed");
}

export function offeredRidesFor(driverId: string, rides: RideOffer[] = sampleRideOffers) {
  return rides.filter((ride) => ride.driverId === driverId && ride.status === "offered");
}

export function liveRidesFor(driverId: string, rides: RideOffer[] = sampleRideOffers) {
  return rides.filter(
    (ride) =>
      ride.driverId === driverId &&
      (ride.status === "accepted" || ride.status === "arrived" || ride.status === "active"),
  );
}

export function rideTotals(rides: RideOffer[]) {
  const completed = rides.filter((ride) => ride.status === "completed");
  return {
    rides: completed.length,
    gross: roundMoney(completed.reduce((total, ride) => total + rideGross(ride), 0)),
    commission: roundMoney(completed.reduce((total, ride) => total + rideCommission(ride), 0)),
    net: roundMoney(completed.reduce((total, ride) => total + rideNet(ride), 0)),
    distance: roundMoney(completed.reduce((total, ride) => total + ride.distanceKm, 0)),
    minutes: completed.reduce((total, ride) => total + ride.minutes, 0),
  };
}

/**
 * Wallet balance nets cash rides against digital payouts and commission.
 *
 * Wallet/card/mobile-money fares land with the company, so the driver is owed
 * the net. Cash fares are already in the driver's hand, so only the company
 * commission reduces the digital balance. Pending cashouts are reserved until
 * accounting approves or rejects them. The instant-pay fee comes out of the
 * requested amount rather than being charged on top, so only the amount
 * reduces the balance.
 */
export function driverBalance(rides: RideOffer[], cashouts: CashoutRequest[], driverId: string) {
  const completed = completedRidesFor(driverId, rides);
  const digital = completed
    .filter((ride) => ride.payment !== "Cash")
    .reduce((total, ride) => total + rideNet(ride), 0);
  const cashCommission = completed
    .filter((ride) => ride.payment === "Cash")
    .reduce((total, ride) => total + rideCommission(ride), 0);
  const reserved = cashouts
    .filter(
      (request) =>
        request.driverId === driverId &&
        (request.status === "pending" || request.status === "paid"),
    )
    .reduce((total, request) => total + request.amount, 0);
  return {
    balance: roundMoney(digital - cashCommission - reserved),
    digital: roundMoney(digital),
    cashCommission: roundMoney(cashCommission),
    reserved: roundMoney(reserved),
  };
}

export type ActivityMetrics = {
  completed: number;
  accepted: number;
  cancelled: number;
  acceptanceRate: number;
  cancellationRate: number;
  rating: number | null;
  score: number;
};

export function activityFor(
  driverId: string,
  rides: RideOffer[] = sampleRideOffers,
): ActivityMetrics {
  const history = rides.filter((ride) => ride.driverId === driverId && ride.status !== "offered");
  const completed = history.filter((ride) => ride.status === "completed");
  const cancelled = history.filter((ride) => ride.status === "cancelled");
  const declined = history.filter((ride) => ride.status === "declined");
  const accepted = history.length - declined.length;
  const acceptanceRate = history.length ? Math.round((accepted / history.length) * 100) : 100;
  const cancellationRate = accepted ? Math.round((cancelled.length / accepted) * 100) : 0;
  const rated = completed.filter((ride) => typeof ride.stars === "number");
  const rating = rated.length
    ? roundMoney(rated.reduce((total, ride) => total + (ride.stars ?? 0), 0) / rated.length)
    : null;
  const score = Math.max(
    0,
    Math.min(
      100,
      Math.round(
        acceptanceRate * 0.35 +
          (100 - cancellationRate) * 0.25 +
          (rating ? (rating / 5) * 100 : 80) * 0.4,
      ),
    ),
  );
  return {
    completed: completed.length,
    accepted,
    cancelled: cancelled.length,
    acceptanceRate,
    cancellationRate,
    rating,
    score,
  };
}

export function questProgress(quest: RideQuest) {
  return Math.min(100, Math.round((quest.progress / quest.target) * 100));
}

/** Advances every active quest with one completed ride and its net fare. */
export function advanceQuests(quests: RideQuest[], net: number) {
  return quests.map((quest) => {
    if (quest.progress >= quest.target) return quest;
    const step = quest.unit === "rides" ? 1 : net;
    return { ...quest, progress: roundMoney(Math.min(quest.target, quest.progress + step)) };
  });
}

export function verificationProgress(verifications: DriverVerification[]) {
  const verified = verifications.filter((item) => item.status === "verified").length;
  return {
    verified,
    pending: verifications.filter((item) => item.status === "pending").length,
    rejected: verifications.filter((item) => item.status === "rejected").length,
    required: driverVerificationKinds.length,
    percent: Math.round((verified / driverVerificationKinds.length) * 100),
    complete: driverVerificationKinds.every((kind) =>
      verifications.some((item) => item.kind === kind && item.status === "verified"),
    ),
  };
}

export function offerMatchesDestination(offer: RideOffer, mode: DestinationMode | undefined) {
  if (!mode?.active) return true;
  const target = mode.destination.trim().toLowerCase();
  if (!target) return true;
  return `${offer.dropoff} ${offer.dropoffDetail}`.toLowerCase().includes(target);
}

export function quoteRide(distanceKm: number, minutes: number, surge: number) {
  const base = Math.max(4, 2 + distanceKm * 0.62 + minutes * 0.11);
  return {
    fare: roundMoney(base),
    surge: Math.max(1, Math.round(surge * 100) / 100),
    total: roundMoney(base * Math.max(1, surge)),
  };
}

export function nextRideId(rides: RideOffer[]) {
  const highest = Math.max(0, ...rides.map((ride) => Number(ride.id.split("-")[1]) || 0));
  return `OFF-${highest + 1}`;
}

const riderNames = [
  "Tafadzwa G.",
  "Rutendo P.",
  "Blessing M.",
  "Tanaka S.",
  "Vimbai K.",
  "Panashe D.",
  "Anesu R.",
  "Mazvita C.",
];

const pickupSpots = [
  { name: "CBD · Copacabana", detail: "Kaguvi Street taxi rank" },
  { name: "Eastgate Mall · Robert Mugabe Rd", detail: "Taxi rank, bay 2" },
  { name: "Avondale Shops", detail: "Rank opposite the supermarket" },
  { name: "Joina City · Julius Nyerere Way", detail: "Pick-up lane outside entrance B" },
  { name: "Borrowdale · Sam Levy's Village", detail: "Pickup zone by gate 1" },
];

/** Build the next deterministic offer, biased toward the active destination mode. */
export function makeRideOffer(
  driverId: string,
  rides: RideOffer[],
  destinationMode?: DestinationMode,
): RideOffer {
  const index = rides.length % riderNames.length;
  const zone = sampleSurgeZones[index % sampleSurgeZones.length] ?? sampleSurgeZones[0]!;
  const rideNumber = (Number(nextRideId(rides).split("-")[1]) || rides.length) % 7;
  const pickup = pickupSpots[rideNumber % pickupSpots.length] ?? pickupSpots[0]!;
  const targetName =
    destinationMode?.active && destinationMode.destination
      ? destinationMode.destination
      : (destinations[rideNumber % destinations.length]?.name ?? "Avondale");
  const longHaul =
    destinationMode?.active &&
    longHaulDestinations.some((item) => item.name === destinationMode.destination);
  const routeDistance = longHaul ? 18.4 : 5.2 + (rideNumber % 5) * 1.7;
  const routeMinutes = Math.round(routeDistance * 2.1);
  const surge = zone.multiplier;
  const quote = quoteRide(routeDistance, routeMinutes, surge);
  const payment: PaymentMethod =
    rideNumber % 3 === 0 ? "Cash" : rideNumber % 3 === 1 ? "Wallet" : "Card";
  return {
    id: nextRideId(rides),
    driverId,
    riderName: riderNames[index] ?? riderNames[0]!,
    riderRating: 4.4 + (rideNumber % 6) / 10,
    riderTrips: 24 + rideNumber * 23,
    pickup: pickup.name,
    pickupDetail: pickup.detail,
    dropoff: longHaul
      ? `${targetName} · long haul`
      : `${targetName} · ${pickupSpots[(rideNumber + 2) % pickupSpots.length]?.detail ?? "drop-off"}`,
    dropoffDetail: longHaul
      ? "Drop at the main terminal, confirm with the rider"
      : `Drop at the ${targetName} address the rider shared`,
    distanceKm: roundMoney(routeDistance),
    minutes: routeMinutes,
    pickupKm: roundMoney(0.4 + (rideNumber % 4) * 0.4),
    fare: quote.fare,
    surge: quote.surge,
    payment,
    requestedAt: "Just now",
    status: "offered",
    pickupCode: String(1000 + ((rides.length * 137 + 421) % 9000)),
    note: rideNumber % 2 === 0 ? "1 passenger" : "2 passengers · small bag",
  };
}

export function cashoutReference(request: CashoutRequest) {
  return request.method === "EcoCash" ? "EcoCash •••• 4412" : "CBZ •••• 4821";
}
