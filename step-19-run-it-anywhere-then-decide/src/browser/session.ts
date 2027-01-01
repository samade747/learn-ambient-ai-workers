import {
  Browser,
  browserRun,
  DurableBrowserSessionStore,
} from "agents/browser";
import { allowed, files } from "./flow.js";
export function session(
  env: any,
  storage: DurableObjectStorage,
  s: any,
  save: () => Promise<void>,
) {
  const cfg = files[s.org],
    root = "https://" + cfg.hosts[0];
  if (!allowed(s.org, root) || !cfg.vault) throw Error("denied");
  const browser = new Browser({
    name: s.org,
    store: new DurableBrowserSessionStore(storage),
    provider: browserRun(env.BROWSER, {
      keepAliveMs: s.mode === "otp" ? 620000 : 60000,
      recording: true,
      guardrails: { allowedDomains: cfg.hosts },
    }),
  });
  let c: any, id: string;
  const send = (method: string, params = {}) =>
    c.cdp.send(method, params, { sessionId: id });
  async function evaluate(expression: string) {
    const r = await send("Runtime.evaluate", {
      expression,
      returnByValue: true,
      awaitPromise: true,
    });
    if (r.exceptionDetails) throw Error("transport");
    return r.result.value;
  }
  async function event(path: string) {
    s.events.push(cfg.hosts[0] + path);
    await save();
  }
  async function wait(expr: string) {
    for (let i = 0; i < 50; i++) {
      try {
        if (await evaluate(expr)) return;
      } catch {}
      await new Promise((r) => setTimeout(r, 150));
    }
    throw Error("transport");
  }
  const q = JSON.stringify;
  async function start() {
    if (c) return;
    c = await browser.connect();
    const targets = (await c.cdp.send("Target.getTargets")).targetInfos;
    const page = targets.find(
      (t) => t.type === "page" && t.targetId === c.activeTargetId,
    );
    const target =
      page?.targetId ??
      (await c.cdp.send("Target.createTarget", { url: "about:blank" }))
        .targetId;
    id = await c.cdp.attachToTarget(target);
    await c.setActiveTarget(target);
    if (
      page &&
      s.status === "resuming" &&
      page.url === root + "/otp" &&
      (await evaluate(
        "document.body.textContent.includes('Verified by person')",
      ))
    )
      return;
    if (s.status === "resuming" && page) return false;
    await send("Page.enable");
    const nav = await send("Page.navigate", { url: root + "/login" });
    if (nav.errorText) throw Error("transport");
    await wait(
      "location.href===" +
        q(root + "/login") +
        "&&!!document.querySelector('input[name=password]')",
    );
    await event("/login");
    const login = await evaluate(
      `(async()=>{const f=document.forms[0];if(f.action!==location.href||f.method!=='post')return 'layout';const d=new FormData(f);for(const [k,v] of Object.entries(${q({ user: env.LOGIN, password: env.PASSWORD, mode: s.mode, batch: s.batch })}))d.set(k,v);const r=await fetch('/login',{method:'POST',body:d,redirect:'error'});const html=await r.text();if(r.status===401)return 'expired';if(!r.ok)return 'rejected';if(html.includes('One-time code')){const form=new DOMParser().parseFromString(html,'text/html').querySelector('form');if(form?.getAttribute('action')!='/otp')return 'layout';document.body.replaceChildren(form);return 'challenge'}return html.includes('Signed in')?'ok':'layout'})()`,
    );
    if (login === "expired") throw Error("expired");
    if (login === "challenge") return false;
    if (login !== "ok") throw Error(login);
    await event("/login");
    return true;
  }
  async function get(path: string, selector?: string) {
    if (!cfg.reads.includes(path)) throw Error("denied");
    const value = await evaluate(
      `fetch('/${path}',{redirect:'error'}).then(async r=>{if(!r.ok)throw Error();const t=await r.text();return ${selector ? "new DOMParser().parseFromString(t,'text/html').querySelector(" + q(selector) + ")?.textContent" : "t"}})`,
    );
    await event("/" + path);
    if (!value) throw Error("redesign");
    return JSON.parse(value);
  }
  return {
    save,
    async read() {
      if ((await start()) === false)
        return { challenge: true, restarted: c.restarted };
      if (s.mode === "offsite") {
        const tab = await c.cdp.send("Target.createTarget", {
          url: "about:blank",
        });
        const other = await c.cdp.attachToTarget(tab.targetId);
        await c.cdp.send("Network.enable", {}, { sessionId: other });
        const denied = c.cdp
          .waitFor("Network.responseReceived", {
            sessionId: other,
            timeoutMs: 6000,
            predicate: (e) => e.params.type === "Document",
          })
          .catch(() => null);
        await c.cdp.send(
          "Page.navigate",
          { url: "https://example.org/" },
          { sessionId: other },
        );
        const response = (await denied)?.params.response;
        const headers = new Headers(response?.headers);
        s.guardStatus = response?.status ?? 0;
        s.guardrails = headers.get("cf-mitigated") === "guardrails";
        s.deniedHost =
          headers.get("cf-brapi-guardrails-reason") === "not-in-allowlist";
        s.blocked =
          s.guardStatus === 403 && s.guardrails && s.deniedHost
            ? "BLOCKED HTTP 403"
            : null;
        await save();
        await c.cdp.send("Target.closeTarget", { targetId: tab.targetId });
        if (!s.blocked) throw Error("unfenced");
      }
      return {
        statement: await get("statement", "#statement"),
        invoices: await get("open", "#invoices"),
        document: await get("invoice"),
      };
    },
    async count() {
      if ((await start()) === false) throw Error("denied");
      return get("advice", "#count");
    },
    async upload(fields: string[]) {
      const enc = new TextEncoder(),
        key = await crypto.subtle.importKey(
          "raw",
          enc.encode(env.SEAL),
          { name: "HMAC", hash: "SHA-256" },
          false,
          ["sign"],
        );
      const seal = Array.from(
        new Uint8Array(
          await crypto.subtle.sign("HMAC", key, enc.encode(q(fields))),
        ),
        (x) => x.toString(16).padStart(2, "0"),
      ).join("");
      const status = await evaluate(
        `(async()=>{const [,invoice,date,name,text]=${q(fields)},d=new FormData();d.append('file',new File([text],name));d.append('invoice',invoice);d.append('date',date);d.append('seal',${q(seal)});return (await fetch('/advice',{method:'POST',body:d,redirect:'error'})).status})()`,
      );
      if (![201, 409].includes(status)) throw Error("transport");
      s.uploads = (s.uploads || 0) + Number(status === 201);
      await event("/advice");
    },
    async view() {
      return (await browser.liveView({ mode: "tab" }))?.targets.find((t) =>
        t.pageUrl?.startsWith(root + "/"),
      )?.url;
    },
    async finish() {
      c?.cdp.disconnect();
      if (s.status !== "waiting") await browser.close();
    },
  };
}
