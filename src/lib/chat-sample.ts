export type ContactKind = "driver" | "sales" | "support" | "workshop" | "client" | "supplier";

export type ChatContact = {
  id: string;
  ref: string;
  name: string;
  handle: string;
  kind: ContactKind;
  label: string;
  phone: string;
  online: boolean;
  intro: string;
  photo?: string;
};

export type ChatMessage = {
  id: string;
  text: string;
  at: string;
  mine: boolean;
  image?: string;
};

export const kindLabel: Record<ContactKind, string> = {
  driver: "Driver",
  sales: "Sales",
  support: "Support",
  workshop: "Workshop",
  client: "Client",
  supplier: "Supplier",
};

// Partner accounts keep their own sign-in. The owner sees the label, handle,
// and owner-side reference number for each one.
export const partnerContacts: ChatContact[] = [
  {
    id: "ACC-3102",
    ref: "ACC-3102",
    name: "Tariro Mutasa",
    handle: "@tariro.sales",
    kind: "sales",
    label: "Sales · hires desk",
    phone: "+263 78 221 5540",
    online: true,
    intro: "Quotes, hire bookings, and client follow-ups.",
  },
  {
    id: "ACC-3100",
    ref: "ACC-3100",
    name: "Rutendo Chuma",
    handle: "@rutendo.support",
    kind: "support",
    label: "Support · owner desk",
    phone: "+263 71 770 2214",
    online: true,
    intro: "Driver tickets, client issues, and escalations.",
  },
  {
    id: "ACC-4471",
    ref: "ACC-4471",
    name: "Joseph Mhaka",
    handle: "@kaguvi.joseph",
    kind: "workshop",
    label: "Workshop · Kaguvi Auto",
    phone: "+263 77 514 8821",
    online: false,
    intro: "Services, brakes, tyres, and safety inspections.",
  },
  {
    id: "ACC-5520",
    ref: "ACC-5520",
    name: "Kariba Retreat",
    handle: "@kariba.retreat",
    kind: "client",
    label: "Client · Kariba hire",
    phone: "+263 77 900 1180",
    online: false,
    intro: "4-day Kariba booking · 20 Nov.",
  },
  {
    id: "ACC-5518",
    ref: "ACC-5518",
    name: "Delta Beverages",
    handle: "@delta.fleet",
    kind: "client",
    label: "Client · fleet hire",
    phone: "+263 71 220 4410",
    online: true,
    intro: "Bulawayo hire · 15 Nov.",
  },
  {
    id: "ACC-2210",
    ref: "ACC-2210",
    name: "TotalEnergies Mount Pleasant",
    handle: "@total.mp",
    kind: "supplier",
    label: "Supplier · fuel",
    phone: "+263 78 001 5502",
    online: false,
    intro: "Fuel account and monthly statements.",
  },
  {
    id: "ACC-2264",
    ref: "ACC-2264",
    name: "Zim Tyres & Parts",
    handle: "@zimtyres",
    kind: "supplier",
    label: "Supplier · tyres & parts",
    phone: "+263 77 300 8841",
    online: false,
    intro: "Tyres, brake pads, and parts quotes.",
  },
];

export const sampleThreads: Record<string, ChatMessage[]> = {
  "ACC-3102": [
    {
      id: "MSG-101",
      text: "The Kariba Retreat quote is ready: 4 days, AHA 0916, $600.",
      at: "Yesterday, 16:10",
      mine: false,
    },
    {
      id: "MSG-102",
      text: "Send it through and hold the vehicle.",
      at: "Yesterday, 16:14",
      mine: true,
    },
    {
      id: "MSG-103",
      text: "Held until Friday. They asked whether a second driver is possible.",
      at: "Today, 08:02",
      mine: false,
    },
  ],
  "ACC-3100": [
    {
      id: "MSG-111",
      text: "Casper's sign-in issue is fixed. Two driver tickets are still open.",
      at: "Today, 07:48",
      mine: false,
    },
    {
      id: "MSG-112",
      text: "Thanks. Keep the cash dispute open until banking.",
      at: "Today, 07:52",
      mine: true,
    },
    {
      id: "MSG-113",
      text: "Noted — linked to CASH-86 and flagged for accounting.",
      at: "Today, 07:55",
      mine: false,
    },
  ],
  "ACC-4471": [
    {
      id: "MSG-121",
      text: "Brake pads on AHA 0917 are at 2 mm. $60 fitted.",
      at: "Yesterday, 15:26",
      mine: false,
    },
    {
      id: "MSG-122",
      text: "Book it for Thursday morning. Use the company account.",
      at: "Yesterday, 15:40",
      mine: true,
    },
    {
      id: "MSG-123",
      text: "Booked. I will send the invoice once the job card is closed.",
      at: "Today, 06:18",
      mine: false,
    },
  ],
  "ACC-5520": [
    {
      id: "MSG-131",
      text: "Can we add a second driver for the Kariba trip?",
      at: "Today, 08:22",
      mine: false,
    },
  ],
  "ACC-5518": [
    {
      id: "MSG-141",
      text: "Pickup confirmed for 06:00 at Belmont. Two passengers.",
      at: "Yesterday, 14:04",
      mine: false,
    },
    {
      id: "MSG-142",
      text: "Confirmed. Tatanda will be there by 05:40.",
      at: "Yesterday, 14:20",
      mine: true,
    },
  ],
  "ACC-2210": [
    {
      id: "MSG-151",
      text: "October statement is ready. Balance is $412.80.",
      at: "12 Nov, 09:10",
      mine: false,
    },
  ],
  "ACC-2264": [
    {
      id: "MSG-161",
      text: "Two 195/65 R15 tyres are ready for collection.",
      at: "Today, 07:30",
      mine: false,
    },
  ],
  "DRV-10": [
    {
      id: "MSG-171",
      text: "Traffic on Samora Machel. ETA to Borrowdale is 12 minutes.",
      at: "Today, 08:12",
      mine: false,
    },
    {
      id: "MSG-172",
      text: "Keep me posted. Cash handover at 18:00.",
      at: "Today, 08:15",
      mine: true,
    },
  ],
  "DRV-11": [
    {
      id: "MSG-181",
      text: "Picked up the Avondale trip. All good.",
      at: "Yesterday, 17:22",
      mine: false,
    },
    {
      id: "MSG-182",
      text: "Thanks — pre-trip pass is on file.",
      at: "Yesterday, 17:26",
      mine: true,
    },
  ],
};

export const sampleUnread: Record<string, number> = {
  "ACC-4471": 2,
  "ACC-5520": 1,
  "ACC-2264": 1,
  "DRV-10": 1,
};

export function initialsOf(name: string) {
  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase();
}

export function threadTime(messages: ChatMessage[] | undefined) {
  const last = messages?.at(-1);
  if (!last) return "";
  return last.at.includes(",") ? last.at.slice(last.at.indexOf(",") + 1).trim() : last.at;
}
