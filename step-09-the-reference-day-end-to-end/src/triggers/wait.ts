import { DurableObject } from "cloudflare:workers";
export class ApprovalWait extends DurableObject<Env> {
  private instance = crypto.randomUUID();
  async begin() {
    const store = this.ctx.storage;
    if (!(await store.get("waiting"))) {
      await store.put("waiting", this.instance);
      await store.setAlarm(Date.now() + 86400000);
    }
    return this.instance;
  }
  async checkpoint(){
    const original=await this.ctx.storage.get<string>("waiting");
    return {pending:!!original,cold:!!original && original!==this.instance};
  }
  async resume() {
    const store = this.ctx.storage;
    const before = await store.get<string>("waiting");
    if (!before) throw Error("Approval not pending");
    await store.deleteAlarm();
    await store.put("resumed", true);
    return { resumed: true, cold: before !== this.instance };
  }
  async alarm() {
    await this.ctx.storage.put("reminderDue", true);
  }
}
