export type ApprovalPolicy = {
  /** Cash hand-ins at or above this amount need a second, signed approval. */
  tier2Threshold: number;
  /** When off, every hand-in banks on the first counting decision. */
  signatureRequired: boolean;
};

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
  approvals: ApprovalPolicy;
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
  approvals: {
    tier2Threshold: 50,
    signatureRequired: true,
  },
};
