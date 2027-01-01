import { readFileSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
const payload = JSON.parse(readFileSync(process.argv[2] || 0, "utf8"));
const x = payload.input;
const bank = (k) =>
  x[k + ".csv"].trim().split("\n")[1].split(",").slice(4).map(Number);
const [opening] = bank("bank-open"),
  [debit, balance] = bank("bank-repair");
if (balance !== opening - debit) throw Error("Bank mismatch");
const rows = [
  ["Opening 3 March", opening, "bank-open.csv"],
  ["Repair", -debit, "bank-repair.csv"],
  ["Bank balance", balance, "bank-repair.csv"],
  ["Supplier due", x.statement.data.amount, "MF-2291"],
  [
    "Expected only",
    Number(x["forecast.txt"].match(/PKR (\d+)/)[1]),
    "forecast.txt",
  ],
  [
    "Payroll due",
    Number(x["payroll.ics"].match(/PKR (\d+)/)[1]),
    "payroll.ics",
  ],
  [
    "After payroll",
    balance - Number(x["payroll.ics"].match(/PKR (\d+)/)[1]),
    "bank-repair.csv + payroll.ics",
  ],
];
if (payload.query) {
  const db = new DatabaseSync(":memory:");
  db.exec("CREATE TABLE ledger(label TEXT,pkr INTEGER,source TEXT)");
  for (const row of rows)
    db.prepare("insert into ledger values(?,?,?)").run(...row);
  db.exec("PRAGMA query_only=ON");
  if (
    !/^select [a-z0-9_ ,()*+<>=.-]{1,180} from ledger( where [a-z0-9_ <>=.-]{1,60})?$/i.test(
      payload.query,
    ) ||
    /\b(join|select.*select|load_extension|randomblob|zeroblob|printf|format)\b/i.test(
      payload.query,
    )
  )
    throw Error("Read only");
  process.stdout.write(JSON.stringify(db.prepare(payload.query).all()));
} else {
  const row = (values) =>
    "<Row>" +
    values
      .map(
        (v) =>
          '<Cell><Data ss:Type="' +
          (typeof v === "number" ? "Number" : "String") +
          '">' +
          v +
          "</Data></Cell>",
      )
      .join("") +
    "</Row>";
  const sheet = (name, values) =>
    '<Worksheet ss:Name="' +
    name +
    '"><Table>' +
    values.map(row).join("") +
    "</Table></Worksheet>";
  process.stdout.write(
    '<?xml version="1.0"?><?mso-application progid="Excel.Sheet"?><Workbook xmlns="urn:schemas-microsoft-com:office:spreadsheet" xmlns:ss="urn:schemas-microsoft-com:office:spreadsheet">' +
      sheet("February close review", [
        ["March context only", "PKR", "Source"],
        ...rows,
        ["Fuel receipt and withdrawal pending", "Review", "close.txt"],
      ]) +
      sheet("Sources", [
        ["Reference", "Version"],
        ...rows.map((r) => [r[2], "v1"]),
        ["close.txt", "v1"],
      ]) +
      "</Workbook>",
  );
}
