export type Period = 'Today' | 'Yesterday' | 'This week';
export type SampleTrip = { id: string; origin: string; destination: string; time: string; distance: number; minutes: number; fare: number; payment: string };
export const sampleTrips: SampleTrip[] = [
 { id: 'TD-1043', origin: 'Avondale', destination: 'Borrowdale', time: '16:42', distance: 8.2, minutes: 18, fare: 6.5, payment: 'Wallet' },
 { id: 'TD-1042', origin: 'CBD', destination: 'Mount Pleasant', time: '14:18', distance: 11.6, minutes: 24, fare: 8, payment: 'Wallet' },
 { id: 'TD-1041', origin: 'Eastlea', destination: 'Avondale', time: '10:35', distance: 6.4, minutes: 15, fare: 5, payment: 'Cash' },
];
export function tripsForPeriod(period: Period) { return period === 'Today' ? [] : sampleTrips; }
export function tripSummary(trips: SampleTrip[]) { return { count: trips.length, fare: trips.reduce((n,t) => n+t.fare,0), distance: trips.reduce((n,t) => n+t.distance,0), minutes: trips.reduce((n,t) => n+t.minutes,0) }; }
export function tripCsv(trips: SampleTrip[]) { return ['Sample trip ID,Origin,Destination,Time,Distance km,Fare USD,Payment',...trips.map(t => [t.id,t.origin,t.destination,t.time,t.distance,t.fare.toFixed(2),t.payment].join(','))].join('\n'); }
export const destinations = [
 { name:'Avondale', distance:5.4, minutes:14, x:342, y:189, path:'M430 354L415 293L381 265L342 189' },
 { name:'Borrowdale', distance:12.8, minutes:28, x:634, y:85, path:'M430 354L415 293L485 240L562 149L634 85' },
 { name:'Mount Pleasant', distance:11.6, minutes:24, x:395, y:74, path:'M430 354L415 293L381 265L342 189L395 74' },
 { name:'Eastlea', distance:6.4, minutes:15, x:639, y:320, path:'M430 354L494 372L556 343L639 320' },
] as const;
export function findDestination(query:string) { return destinations.find(d => d.name.toLowerCase() === query.trim().toLowerCase()); }
export function assistantReply(query:string,name:string,online:boolean) {
 const q=query.toLowerCase();
 if (/earn|trip|ride|money/.test(q)) return 'Today: 0 trips and $0.00. Yesterday: 3 sample trips totaling $19.50. Open Earnings for individual records.';
 if (/car|vehicle|insurance|license|document|verify/.test(q)) return 'Your sample vehicle is a Toyota Corolla with 4 passenger seats. Identity and vehicle documents have not been submitted. Check them in Profile.';
 if (/online|offline|shift|status/.test(q)) return `Your sample availability is ${online ? 'online' : 'offline'}. Change it from Home. This does not dispatch real rides.`;
 if (/hello|hi\b/.test(q)) return `Hello, ${name.split(' ')[0]}. Would you like to check earnings, vehicle details, or availability?`;
 return 'I can look up sample earnings, vehicle details, and availability. Live assistance and voice are not connected.';
}
