import { DurableObject } from "cloudflare:workers";
import { CONTRACT } from "./contract";
import { cost, models, qwenTiers } from "./model";

export const shared = (env: Env) =>
  env.COORDINATOR.getByName("coordinator-" + CONTRACT.workerId);
export function price(env: Env, u: { input: number; output: number }) {
  return cost(
    { inputM: u.input / 1e6, outputM: u.output / 1e6 },
    env.MODEL === "economy" ? qwenTiers.short : models.haiku.peak,
  );
}
const units = (n: number) => Math.round(n * 1e9);
const month = () => new Date().toISOString().slice(0, 7);
export class Coordinator extends DurableObject<Env> {
  private sql = this.ctx.storage.sql;
  constructor(ctx: DurableObjectState, env: Env) {
    super(ctx, env);
    this.sql
      .exec(`CREATE TABLE IF NOT EXISTS settings(id INTEGER PRIMARY KEY,release TEXT,revoked INTEGER,reason TEXT,actor TEXT,cap INTEGER);
 CREATE TABLE IF NOT EXISTS reservations(id TEXT PRIMARY KEY,month TEXT,purpose TEXT,amount INTEGER,settled INTEGER);
 CREATE TABLE IF NOT EXISTS memory(name TEXT PRIMARY KEY,value TEXT,version INTEGER);
 CREATE TABLE IF NOT EXISTS conflicts(name TEXT,value TEXT,expected INTEGER);
 CREATE TABLE IF NOT EXISTS locks(resource TEXT PRIMARY KEY,holder TEXT,expires INTEGER);`);
    this.sql.exec(
      "INSERT OR IGNORE INTO settings VALUES(1,'33.1',0,'','',?)",
      units(CONTRACT.monthlyModelBudgetUsd),
    );
  }
  budget() {
    const limitUsd =
      Number(this.sql.exec("SELECT cap FROM settings").one().cap) / 1e9;
    const spentUsd =
      Number(
        this.sql
          .exec(
            "SELECT coalesce(sum(amount),0) total FROM reservations WHERE month=?",
            month(),
          )
          .one().total,
      ) / 1e9;
    return { limitUsd, spentUsd };
  }
  setBudget(limit: number, spent = 0) {
    if (!Number.isFinite(limit + spent) || limit < 0 || spent < 0)
      throw Error("Invalid budget");
    this.sql.exec("UPDATE settings SET cap=?", units(limit));
    this.sql.exec("DELETE FROM reservations WHERE month=?", month());
    this.sql.exec(
      "INSERT INTO reservations VALUES(?,?,?,?,1)",
      crypto.randomUUID(),
      month(),
      "initial",
      units(spent),
    );
  }
  reserve(amount: number, purpose: string, key?: string) {
    const id = key ?? crypto.randomUUID();
    if (!Number.isFinite(amount) || amount < 0) return { ok: false };
    const prev = this.sql
      .exec("SELECT purpose FROM reservations WHERE id=?", id)
      .toArray()[0];
    if (prev) return { ok: prev.purpose === purpose, id };
    const b = this.budget();
    if (units(b.spentUsd) + units(amount) > units(b.limitUsd))
      return { ok: false };
    this.sql.exec(
      "INSERT INTO reservations VALUES(?,?,?,?,0)",
      id,
      month(),
      purpose,
      units(amount),
    );
    return { ok: true, id };
  }
  settle(id: string, actual: number) {
    if (!Number.isFinite(actual) || actual < 0)
      throw Error("Invalid settlement");
    this.sql.exec(
      "UPDATE reservations SET amount=?,settled=1 WHERE id=? AND settled=0 AND amount>=?",
      units(actual),
      id,
      units(actual),
    );
  }
  lock(resource: string, holder: string, ttl = CONTRACT.lockTtlMs) {
    const now = Date.now();
    if (!Number.isSafeInteger(ttl) || ttl <= 0) return { ok: false };
    const rows = this.sql.exec(
      `INSERT INTO locks VALUES(?,?,?) ON CONFLICT(resource) DO UPDATE SET holder=excluded.holder,expires=excluded.expires
 WHERE locks.expires<=? OR locks.holder=excluded.holder RETURNING holder`,
      resource,
      holder,
      now + ttl,
      now,
    );
    return { ok: rows.toArray().length === 1 };
  }
  unlock(resource: string, holder: string) {
    this.sql.exec(
      "DELETE FROM locks WHERE resource=? AND holder=?",
      resource,
      holder,
    );
  }
  isRevoked() {
    return Boolean(this.sql.exec("SELECT revoked FROM settings").one().revoked);
  }
  revoke(reason: string, by: string) {
    this.sql.exec("UPDATE settings SET revoked=1,reason=?,actor=?", reason, by);
  }
  unrevoke(by: string) {
    this.sql.exec("UPDATE settings SET revoked=0,actor=?", by);
  }
  memory(name: string) {
    return (
      this.sql
        .exec<{
          value: string;
          version: number;
        }>("SELECT value,version FROM memory WHERE name=?", name)
        .toArray()[0] ?? { value: "", version: 0 }
    );
  }
  updateMemory(name: string, value: string, expected: number) {
    if (this.memory(name).version !== expected) {
      this.sql.exec(
        "INSERT INTO conflicts VALUES(?,?,?)",
        name,
        value,
        expected,
      );
      return { ok: false, review: true };
    }
    this.sql.exec(
      "INSERT OR REPLACE INTO memory VALUES(?,?,?)",
      name,
      value,
      expected + 1,
    );
    return { ok: true, version: expected + 1 };
  }
  activeRelease() {
    return String(this.sql.exec("SELECT release FROM settings").one().release);
  }
  activateRelease(next: string, expected: string) {
    return {
      ok: !!this.sql
        .exec(
          "UPDATE settings SET release=? WHERE release=? RETURNING release",
          next,
          expected,
        )
        .toArray().length,
    };
  }
}
