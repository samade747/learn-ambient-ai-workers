import { getSandbox, Sandbox } from "@cloudflare/sandbox";
import { authorize, policy, verify, books, withinRetention } from "./control.js";
export class Computer extends Sandbox {
  enableInternet = false;
  allowedHosts: string[] = [];
  sleepAfter = "2m";
}
export function machine(env: any, org: string, provider: string) {
  const spec = policy(org),
    prefix = "org:" + org + "/ledger-desk/2027-02/",
    bucket: R2Bucket = env.FOLDERS;
  let box: any;
  const read = async (name: string) => {
    authorize(org, "read", name);
    if (!bucket) return null;
    const o = await bucket.get(prefix + name);
    if (!o) return null;
    // A concurrent run may already have replaced this key. Leave physical
    // deletion to the bucket lifecycle rather than deleting a newer workbook.
    if (!withinRetention(org, o.uploaded)) return null;
    return o.text();
  };
  return {
    async start() {
      authorize(org, "start");
      if (!env.COMPUTER || !bucket) throw Error("unavailable");
      box = getSandbox(env.COMPUTER, "org-" + org + "-ledger-desk", {
        sleepAfter: "2m",
      });
    },
    async restore() {
      const data = await read("input.json");
      return data ? JSON.parse(data) : null;
    },
    async save(data: any) {
      authorize(org, "save");
      if (!(await bucket.put(prefix + "input.json", JSON.stringify(data))))
        throw Error("Input storage unconfirmed");
    },
    async job(input: any, query?: string) {
      authorize(org, query ? "analysis" : "job", query || "reconcile-bank");
      await box.writeFile(
        "/workspace/input.json",
        JSON.stringify({ input, query }),
      );
      const r = await box.exec(
        "env -i /usr/local/bin/node /opt/jobs/reconcile-bank.mjs /workspace/input.json",
        { timeout: spec.timeout },
      );
      if (!r.success || r.stdout.length > 65536) throw Error("Job failed");
      return r.stdout;
    },
    async publish(doc: string) {
      authorize(org, "write", "close.xml");
      verify(doc, books(org, provider));
      return Boolean(await bucket.put(prefix + "close.xml", doc));
    },
    async download() {
      const xml = await read("close.xml");
      if (xml) verify(xml, books(org, provider));
      return xml;
    },
    async stop() {
      if (box) await box.destroy();
    },
  };
}
