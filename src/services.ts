import type { Id } from "./routes";
export type Values = Record<string, string>;
export interface Row {
  key: string;
  cells: Values;
}
export interface Result {
  columns: string[];
  rows: Row[];
  message?: string;
}
export interface Preview extends Result {
  title: string;
  subtitle: string;
}
export interface Outcome {
  message?: string;

  values?: Values;
  next?: Id;
  record?: string;
  preview?: Preview;
  deleted?: boolean;
}
export interface DemoControls {
  recipients: { name: string; rpn: string }[];
  current(): string;
  choose(rpn: string): void;
  reset(): void;
  history(): string[];
  context(page: Id, record?: string): { key: string; label: string };
}
export class Offline extends Error {}
export interface PensionService {
  demo?: DemoControls;
  options?: Record<string, string[]>;
  detail(page: Id, record: string): Promise<Values>;
  query(
    page: Id,
    grid: string,
    filters: Values,
    record?: string,
  ): Promise<Result>;
  command(
    page: Id,
    action: string,
    values: Values,
    record?: string,
  ): Promise<Outcome | void>;
  report(page: Id, record?: string): Promise<Blob | Preview>;
}
// Replace this adapter only after the authenticated server contracts are known.
async function unavailable(): Promise<never> {
  throw new Offline("Service unavailable");
}
export let service: PensionService = {
  detail: unavailable,
  query: unavailable,
  command: unavailable,
  report: unavailable,
};

export async function initialize() {
  if ((import.meta.env.VITE_DATA_SOURCE ?? "demo") === "demo") {
    service = (await import("./mock/service")).demoService;
  }
}
