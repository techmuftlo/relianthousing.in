export type CrmTarget = "website" | "google";
export type CrmStatus = "pending" | "sending" | "sent" | "failed" | "uncertain" | "skipped";

export interface CrmDeliveryState {
  status: CrmStatus;
  attempts: number;
  updatedAt: string;
  dispatchId?: string;
  code?: string;
  detail?: string;
  httpStatus?: number;
  durationMs?: number;
}

export type CrmDelivery = Partial<Record<CrmTarget, CrmDeliveryState>>;
