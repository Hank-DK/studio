export type ProcessStatus = "pending" | "in-progress" | "completed" | "error";

export interface ProcessStep {
  name: string;
  status: ProcessStatus;
  message?: string;
}
