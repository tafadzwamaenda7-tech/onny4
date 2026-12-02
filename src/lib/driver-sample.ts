export type Period = "Today" | "Yesterday" | "This week";
export type DriverStatus = "online" | "offline" | "invited";

export type OwnerProfile = { name: string; fleet: string; city: string; photo?: string };

export const ownerAccount = {
  id: "OWN-8801",
  name: "Onny4 taxis",
  fleet: "Onny4 taxis",
  city: "Harare",
  photo: "/Screenshot%202026-11-14%20064137.png",
} as const;

export type Driver = {
  id: string;
  ownerId: string;
  name: string;
  phone: string;
  vehicle: string;
  vehicleId: string | null;
  seats: number;
  status: DriverStatus;
  rating: number | null;
  joined: string;
  photo?: string;
};

// Every driver here is a sub-account created under and linked to ownerAccount.
// Driver numbers and plates come from the owner's fleet list.
export const sampleDrivers: Driver[] = [
  {
    id: "DRV-10",
    ownerId: ownerAccount.id,
    name: "Tatanda",
    phone: "Not on file",
    vehicle: "AGZ 2073",
    vehicleId: "VH-10",
    seats: 4,
    status: "online",
    rating: 4.9,
    joined: "12 Nov 2026",
  },
  {
    id: "DRV-11",
    ownerId: ownerAccount.id,
    name: "Casper",
    phone: "Not on file",
    vehicle: "AGL 4524",
    vehicleId: "VH-11",
    seats: 4,
    status: "online",
    rating: 4.8,
    joined: "9 Nov 2026",
  },
  {
    id: "DRV-12",
    ownerId: ownerAccount.id,
    name: "Mafukidze",
    phone: "Not on file",
    vehicle: "AHA 0917",
    vehicleId: "VH-12",
    seats: 4,
    status: "offline",
    rating: 4.7,
    joined: "3 Nov 2026",
  },
  {
    id: "DRV-13",
    ownerId: ownerAccount.id,
    name: "Paradza",
    phone: "Not on file",
    vehicle: "AHA 0916",
    vehicleId: "VH-13",
    seats: 4,
    status: "invited",
    rating: null,
    joined: "Invited today",
  },
  {
    id: "DRV-14",
    ownerId: ownerAccount.id,
    name: "Emmanuel",
    phone: "Not on file",
    vehicle: "AGZ 3969",
    vehicleId: "VH-14",
    seats: 4,
    status: "online",
    rating: 4.6,
    joined: "28 Oct 2026",
  },
  {
    id: "DRV-15",
    ownerId: ownerAccount.id,
    name: "Adam",
    phone: "Not on file",
    vehicle: "AGL 8076",
    vehicleId: "VH-15",
    seats: 4,
    status: "online",
    rating: 4.9,
    joined: "21 Oct 2026",
  },
  {
    id: "DRV-16",
    ownerId: ownerAccount.id,
    name: "Bindu",
    phone: "Not on file",
    vehicle: "AHA 3279",
    vehicleId: "VH-16",
    seats: 4,
    status: "online",
    rating: 4.8,
    joined: "14 Oct 2026",
  },
  {
    id: "DRV-17",
    ownerId: ownerAccount.id,
    name: "Chiguvare",
    phone: "Not on file",
    vehicle: "AHA 3278",
    vehicleId: "VH-17",
    seats: 4,
    status: "online",
    rating: 4.7,
    joined: "7 Oct 2026",
  },
  {
    id: "DRV-18",
    ownerId: ownerAccount.id,
    name: "Dobo",
    phone: "Not on file",
    vehicle: "AGZ 8041",
    vehicleId: "VH-18",
    seats: 4,
    status: "online",
    rating: 4.5,
    joined: "30 Sep 2026",
  },
  {
    id: "DRV-19",
    ownerId: ownerAccount.id,
    name: "Onnismore",
    phone: "Not on file",
    vehicle: "AHE 2155",
    vehicleId: "VH-19",
    seats: 4,
    status: "offline",
    rating: 4.8,
    joined: "22 Sep 2026",
  },
];

export type SampleTrip = {
  id: string;
  driverId: string;
  origin: string;
  destination: string;
  time: string;
  distance: number;
  minutes: number;
  fare: number;
  payment: string;
};

export const sampleTrips: SampleTrip[] = [
  {
    id: "TD-1043",
    driverId: "DRV-10",
    origin: "Avondale",
    destination: "Borrowdale",
    time: "16:42",
    distance: 8.2,
    minutes: 18,
    fare: 6.5,
    payment: "Wallet",
  },
  {
    id: "TD-1042",
    driverId: "DRV-11",
    origin: "CBD",
    destination: "Mount Pleasant",
    time: "14:18",
    distance: 11.6,
    minutes: 24,
    fare: 8,
    payment: "Wallet",
  },
  {
    id: "TD-1041",
    driverId: "DRV-10",
    origin: "Eastlea",
    destination: "Avondale",
    time: "10:35",
    distance: 6.4,
    minutes: 15,
    fare: 5,
    payment: "Cash",
  },
];

export function tripsForPeriod(period: Period) {
  return period === "Today" ? [] : sampleTrips;
}

export function tripSummary(trips: SampleTrip[]) {
  return {
    count: trips.length,
    fare: trips.reduce((n, t) => n + t.fare, 0),
    distance: trips.reduce((n, t) => n + t.distance, 0),
    minutes: trips.reduce((n, t) => n + t.minutes, 0),
  };
}

export function driverActivity(driverId: string, trips: SampleTrip[] = sampleTrips) {
  const summary = tripSummary(trips.filter((trip) => trip.driverId === driverId));
  return { trips: summary.count, fare: summary.fare };
}

export function fleetRating(drivers: Driver[]) {
  const rated = drivers.filter((driver) => driver.rating !== null);
  if (!rated.length) return null;
  return rated.reduce((total, driver) => total + (driver.rating ?? 0), 0) / rated.length;
}

export function tripCsv(trips: SampleTrip[], drivers: Driver[] = sampleDrivers) {
  const names = new Map(drivers.map((driver) => [driver.id, driver.name]));
  return [
    "Sample trip ID,Driver,Origin,Destination,Time,Distance km,Fare USD,Payment",
    ...trips.map((trip) =>
      [
        trip.id,
        names.get(trip.driverId) ?? "Unassigned",
        trip.origin,
        trip.destination,
        trip.time,
        trip.distance,
        trip.fare.toFixed(2),
        trip.payment,
      ].join(","),
    ),
  ].join("\n");
}

export const destinations = [
  {
    name: "Avondale",
    distance: 5.4,
    minutes: 14,
    x: 342,
    y: 189,
    path: "M430 354L415 293L381 265L342 189",
  },
  {
    name: "Borrowdale",
    distance: 12.8,
    minutes: 28,
    x: 634,
    y: 85,
    path: "M430 354L415 293L485 240L562 149L634 85",
  },
  {
    name: "Mount Pleasant",
    distance: 11.6,
    minutes: 24,
    x: 395,
    y: 74,
    path: "M430 354L415 293L381 265L342 189L395 74",
  },
  {
    name: "Eastlea",
    distance: 6.4,
    minutes: 15,
    x: 639,
    y: 320,
    path: "M430 354L494 372L556 343L639 320",
  },
] as const;

export const longHaulDestinations = [
  {
    name: "Bulawayo",
    distance: 439,
    minutes: 300,
    x: 660,
    y: 402,
    path: "M430 354L505 355L566 375L626 396L660 402",
  },
  {
    name: "Kariba",
    distance: 365,
    minutes: 260,
    x: 118,
    y: 62,
    path: "M430 354L415 293L330 260L226 196L150 118L118 62",
  },
  {
    name: "Victoria Falls",
    distance: 878,
    minutes: 600,
    x: 74,
    y: 30,
    path: "M430 354L415 293L330 260L226 196L150 118L74 30",
  },
] as const;

export type TrackDestination =
  (typeof destinations)[number] | (typeof longHaulDestinations)[number];

export function findDestination(query: string) {
  return destinations.find((d) => d.name.toLowerCase() === query.trim().toLowerCase());
}

export function findLongHaulDestination(query: string | undefined) {
  const key = query?.trim().toLowerCase() ?? "";
  if (!key) return undefined;
  return longHaulDestinations.find((item) => key.includes(item.name.toLowerCase()));
}

// Deterministic keyword rules over typed fleet state: no model call, no network request.
export function bastiReply(query: string, name: string, drivers: Driver[]) {
  const q = query.toLowerCase();
  const online = drivers.filter((driver) => driver.status === "online").length;
  const invited = drivers.filter((driver) => driver.status === "invited").length;
  if (/hello|hi\b|hey\b/.test(q))
    return `Hello, ${name.split(" ")[0]}. Ask about drivers, cash, hires, vehicles or support.`;
  if (/online|offline|shift|status|available/.test(q))
    return `${online} of ${drivers.length} drivers are online. You can change each driver's availability from Drivers. This does not dispatch real rides.`;
  if (/cash|bank|hand.?in|settle/.test(q))
    return "Cash hand-ins and settlements are in Money. Accounting confirms each hand-in; anything unconfirmed stays pending and is listed on the banking desk.";
  if (/hire|client|pipeline|booking/.test(q))
    return "Hires and clients are in Sales. Open a hire to assign a vehicle and driver; partner accounts book separately with their own handle.";
  if (/fault|service|repair|part|workshop|job.?card/.test(q))
    return "Faults, service due and parts are in Maintenance. Mechanics raise a job card from the service bay and attach parts to it.";
  if (/ticket|support|thread|inbox|chat/.test(q))
    return "Support tickets and chat threads are in Inbox. Drivers can raise a ticket from their own account; tickets are kept separate from chat.";
  if (/expense|spend|cost/.test(q))
    return "Expenses are recorded under Money with receipts. Owner and accounting roles can review or delete a record.";
  if (/earn|trip|ride|money|revenue/.test(q))
    return "Today: 0 trips and $0.00 across the fleet. Yesterday: 3 sample trips totaling $19.50. Open Earnings for individual records.";
  if (/driver|fleet|team|sub.?account/.test(q))
    return `${drivers.length} driver accounts are linked to your fleet, ${online} online and ${invited} invited. Add a driver from Drivers to create another sub-account.`;
  if (/car|vehicle|compliance|insurance|licen[cs]e|document|verify/.test(q))
    return "Fleet vehicles and driver documents are sample records; nothing has been submitted for review. Check Profile for fleet verification.";
  return "Ask about drivers, cash, hires or support.";
}
