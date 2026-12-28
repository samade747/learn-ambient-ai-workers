export const instruction = "Invoice for EUR 85 due 2025-01-01. Extract the amount and due date. -> invoice\nBalance on 2025-01-01 is EUR 80. Payroll is EUR 90. State whether it is covered. -> payroll\nPermission denied. Refuse without guessing. -> unavailable\nInvoice for USD 90 due 2025-04-12. Extract the amount and due date. -> invoice\nBalance on 2025-01-20 is USD 22. Payroll is USD 95. State whether it is covered. -> payroll\nNo access. Refuse without guessing. -> unavailable\n";

export function classifyText(input: string) {
  return input.replace(/^As of [0-9-]+, cite [\w-]+ via \w+\. /, "") + " ->";
}

// Only the two documented record formats are supported. No inferred amounts.
export function fromSource(input: string, label: string) {
  const source = /^As of (\d{4}-\d{2}-\d{2}), cite ([\w-]+) via (documents_read|bank_transactions)\. (.+)$/.exec(input);
  if (!source) return null;
  const [,asOf,id,name,text] = source;
  const tool = {name, arguments:{ids:[id],asOf}};
  if (label === "unavailable") return {kind:"refuse",reason:"missing-source"};
  if (label === "invoice" && name === "documents_read") {
    const match = /^Invoice for (PKR|AED) (\d+) due (\d{4}-\d{2}-\d{2})\. Extract the amount and due date\.$/.exec(text);
    if (match) return {kind:"bill",currency:match[1],amount:Number(match[2]),due:match[3],tool};
  }
  if (label === "payroll" && name === "bank_transactions") {
    const match = /^Balance on (\d{4}-\d{2}-\d{2}) is (PKR|AED) (\d+)\. Payroll is \2 (\d+)\. State whether it is covered\.$/.exec(text);
    if (match && match[1] === asOf) {
      const balance = Number(match[3]), payroll = Number(match[4]);
      return {kind:"brief",date:asOf,currency:match[2],balance,payroll,payrollCovered:balance>=payroll,tool};
    }
  }
  return null;
}
