export type AppSettings = {
  registration: string;
  vatNumber: string;
  phone: string;
  email: string;
  address: string;
  timezone: string;
  alerts: {
    compliance: boolean;
    cash: boolean;
    tickets: boolean;
  };
};

export const defaultSettings: AppSettings = {
  registration: "CR-88214/2023",
  vatNumber: "VAT-2201457",
  phone: "+263 77 200 4410",
  email: "dispatch@onny4taxis.co.zw",
  address: "12 Borrowdale Road, Harare",
  timezone: "Africa/Harare",
  alerts: {
    compliance: true,
    cash: true,
    tickets: true,
  },
};
