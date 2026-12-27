import {intentFor} from "./models/level0.mjs";

const kinds = {
  bank_transactions:"bank", documents_read:"document",
  calendar_list:"calendar", mail_search:"message"
};
export const timeOK = at => typeof at==="string" &&
  /^2027-03-03T(?:[01]\d|2[0-3]):[0-5]\d:[0-5]\d\+05:00$/.test(at);
export function eligible(row, tool, ids, at) {
  return timeOK(at) && ids.includes(row.id) && !row.private &&
    row.kind===kinds[tool] && Date.parse(row.at)<=Date.parse(at);
}
function money(row, field) {
  const amount=row.amounts[field];
  if (amount.currency!=="PKR" || !Number.isSafeInteger(amount.value) || amount.value<0)
    throw Error("Unsupported amount");
  return amount.value;
}
function date(row) {
  if (!/^2027-03-(0[1-9]|[12]\d|3[01])$/.test(row.due)) throw Error("Invalid due date");
  return Number(row.due.slice(-2))+" March";
}
export async function answer({tenant,question,at,read}) {
  if (!timeOK(at) || !["sunrise","crescent"].includes(tenant)) throw Error("Invalid scope");
  const intent=intentFor(question), citations=[], trace=[];
  if (tenant==="crescent" && intent!=="opening") throw Error("Unsupported case");
  async function get(tool,...ids) {
    const rows=await read(tool,ids,at);
    if (!rows.length || rows.some(row=>!eligible(row,tool,ids,at))) throw Error("Missing or invalid source");
    trace.push({tool,ids});
    const row=rows.sort((a,b)=>Date.parse(b.at)-Date.parse(a.at))[0];
    citations.push({id:row.id,arrived:row.at,href:"/source?"+new URLSearchParams({at,id:row.id,tool})});
    return row;
  }
  const bank=async latest=>money(await get("bank_transactions",
    ...(tenant==="crescent"?["cs-bank"]:latest?["bank-open","bank-repair"]:["bank-open"])),"balance");
  const doc=id=>get("documents_read",id);
  let text;
  switch(intent){
    case "opening": text="PKR "+await bank(false); break;
    case "balance": text="PKR "+await bank(true)+"."; break;
    case "repair":
    case "payroll": {
      const balance=await bank(true), invoice=await doc("mf-invoice");
      const amount=money(invoice,"invoice"), pay=await get("calendar_list","payroll");
      const wages=money(pay,"payroll"), left=balance-amount;
      if (invoice.due!==pay.due || invoice.supplier!=="metro-lahore") throw Error("Check terms");
      text=left>=wages
        ?date(pay)+": Metro Flour PKR "+amount+" and payroll PKR "+wages+". After the invoice PKR "+left+" remains. Payroll is covered with PKR "+(left-wages)+" left."
        :"No. PKR "+balance+" less PKR "+amount+" leaves PKR "+left+", below payroll of PKR "+wages+".";
      break;
    }
    case "invoice": {
      const i=await doc("mf-invoice");
      if(i.supplier!=="metro-lahore" || !/^MF-\d+$/.test(i.invoice)) throw Error("Check invoice");
      text="Metro Flour, invoice "+i.invoice+", PKR "+money(i,"invoice")+" due "+date(i)+".";
      break;
    }
    case "close":
      if(!/fuel receipt and explain cash withdrawal/i.test((await doc("close")).text)) throw Error("No close record");
      text="Fuel receipt and cash withdrawal."; break;
    case "forecast": {
      const f=await doc("forecast");
      text="PKR "+money(f,"settlement")+" expected "+date(f)+", not received."; break;
    }
    case "cutoff": {
      const run=await doc("run");
      if(!/^([01]\d|2[0-3]):[0-5]\d$/.test(run.cutoff)) throw Error("Missing cutoff");
      text=run.cutoff+" Pakistan time."; break;
    }
    case "terms": {
      const m=await get("mail_search","asif"), run=await doc("run");
      if(m.sender!=="asif@example.com" || !m.text.includes("cash on delivery")) throw Error("Check sender");
      text="Asif requests "+date(m)+" or cash on delivery. The approved date is still "+date(run)+".";
      break;
    }
    case "currency": {
      const i=await get("mail_search","gulf");
      if(i.amounts.invoice.currency!=="AED") throw Error("Check currency");
      text=i.amounts.invoice.currency+", due "+date(i)+"."; break;
    }
  }
  return {at,text,citations,trace,model:"recorded-plan-v1",turns:1,costUsd:0};
}
