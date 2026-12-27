import { obj, str } from "@earendil-works/pi-schema";
import type { ToolRegistration } from "@earendil-works/pi-durable";
import { pid, delegate } from "./handoff";
import { db } from "./db";
import { reply } from "./tools";
const period = obj({ client: str(), month: str() });
const reminder = obj({ inDays: str(), invoice: str() });
export function delegation(
  env: Env,
  ctx: DurableObjectState,
  push: (id: string, time: number) => Promise<void>,
) {
  const start: ToolRegistration<typeof period> = {
    name: "start_reconciliation",
    description: "Start one monthly reconciliation.",
    replay: "safe",
    parameters: period,
    async execute({ client, month }, api, context) {
      const processId = await api.memo("process", pid(client, month), context);
      return reply(
        await delegate(
          env,
          { client, month, processId, conversation: ctx.id.name },
          ctx,
        ),
      );
    },
  };
  const status: ToolRegistration<typeof period> = {
    name: "reconciliation_status",
    description: "Read reconciliation status.",
    replay: "safe",
    parameters: period,
    async execute({ client, month }) {
      const id = pid(client, month);
      const [r] = await db(env).query(
        "SELECT status,report_hash FROM processes WHERE process_id=$1",
        [id],
      );
      return reply(
        id +
          ": " +
          (r ? r.status + ", report " + r.report_hash : "not started"),
      );
    },
  };
  const remind: ToolRegistration<typeof reminder> = {
    name: "set_reminder",
    description: "Remind about unpaid invoices.",
    replay: "safe",
    parameters: reminder,
    async execute({ inDays, invoice }, api, context) {
      if (!/^[1-9]\d?$/.test(inDays)) return reply("invalid delay");
      const id = "reminder-" + api.taskId,
        time = await api.memo(
          "due",
          api.now() + Number(inDays) * 86400000,
          context,
        );
      ctx.storage.sql.exec(
        "INSERT OR IGNORE INTO reminders VALUES(?,?,?,0)",
        id,
        invoice,
        time,
      );
      await push(id, time);
      return reply(
        "in " + inDays + " days, if " + invoice + " is still not paid",
      );
    },
  };
  return [start, status, remind];
}
