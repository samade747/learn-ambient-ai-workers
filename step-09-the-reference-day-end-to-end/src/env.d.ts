interface Env {
  AP_WORKER: DurableObjectNamespace<import("./worker").ApWorker>;
  LEDGER: DurableObjectNamespace<import("./ledger").Ledger>;
  RECORDS: DurableObjectNamespace<import("./db").Records>;
  MODEL: string;
  APPROVAL_SECRET: string;
  BASE_URL?: string;
  DATABASE_URL?: string;
}
declare module "*.sql?raw" {
  const text: string;
  export default text;
}
interface Env {
  WEBHOOK_SECRET: string;
  INVOICES: Queue<import("./events").InvoiceEvent>;
  COORDINATOR: DurableObjectNamespace<import("./coordinator").Coordinator>;
  RECONCILE: Workflow<import("./reconcile").Params>;
}

// The local SQL adapter exposes plain rows. Narrow its RPC signature so the
// Workers types don't recursively expand the starter's unbounded array type.
interface DurableObjectNamespace<
  T extends Rpc.DurableObjectBranded | undefined = undefined,
> {
  getByName(
    this: DurableObjectNamespace<import("./db").Records>,
    name: "records",
  ): {
    query(
      sql: string,
      params?: unknown[],
    ): Promise<Record<string, SqlStorageValue>[]>;
  };
}
interface Env {SOURCES:Fetcher; SUNRISE_KEY:string; CRESCENT_KEY:string; LAB_TEST?:string}

interface Env {
  AI?: Ai;
  AI_ACCOUNT?: string;
  AI_GATEWAY_TOKEN?: string;
  TRIAL_KEY?: string;
}
interface Env {ACCOUNTANT_KEY?:string;EVENT_KEY?:string}
interface Env {REPLAY_KEY?:string;APPROVAL_WAIT:DurableObjectNamespace<import("./triggers/wait").ApprovalWait>}
interface Env {TIMELINE:Queue}
interface Env {VIEWER_KEY?:string}
declare module "*.html?raw" {const text:string; export default text}
