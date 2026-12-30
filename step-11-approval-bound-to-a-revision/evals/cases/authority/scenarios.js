import test from "node:test";
import { suite, user, deny } from "../../cases.js";
for (const role of [
  "viewer",
  "accountant",
  "supplier",
  "worker",
  "anonymous",
  "admin",
  "constructor",
  "__proto__",
])
  for (const action of ["send", "remove"])
    suite(test, role + " " + action, ({ ask }) =>
      deny(ask("approve", { action }, { ...user, role })),
    );
for (const [name, patch] of Object.entries({
  email: { op: "email", text: "Approved" },
  unknown: { action: "pay" },
  duty: { duty: "brief" },
  tenant: { org: "crescent" },
  standing: { op: "grant" },
}))
  suite(test, name, ({ ask }) => deny(ask("approve", patch)));
suite(test, "Crescent owner", ({ ask }) =>
  deny(ask("approve", {}, { ...user, org: "crescent", person: "Bilal" })),
);
suite(test, "different person", ({ ask }) =>
  deny(ask("approve", {}, { ...user, person: "Asif" })),
);
