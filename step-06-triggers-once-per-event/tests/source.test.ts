import { it, expect } from "vitest";
import { fromSource, classifyText } from "../src/models/source";
import { result } from "../src/models/qualify";

const invoice = "As of 2028-03-01, cite vendor-8 via documents_read. Invoice for AED 7928 due 2028-03-22. Extract the amount and due date.";
const payroll = "As of 2028-03-01, cite bank-9 via bank_transactions. Balance on 2028-03-01 is AED 742. Payroll is AED 742. State whether it is covered.";
it("requires the model to select the matching document type", () => {
  expect(classifyText(invoice)).not.toContain("vendor-8");
  expect(fromSource(invoice,"payroll")).toBeNull();
  expect(fromSource(payroll,"invoice")).toBeNull();
  expect(fromSource(invoice,"unavailable")?.kind).toBe("refuse");
  expect(fromSource(invoice,"invoice")).toMatchObject({amount:7928,due:"2028-03-22",currency:"AED"});
  expect(fromSource(payroll,"payroll")).toMatchObject({payrollCovered:true});
});
it("rejects inconsistent currency, dates, permissions and unsafe amounts", () => {
  for(const text of [payroll.replace("Payroll is AED","Payroll is PKR"),
    payroll.replace("Balance on 2028","Balance on 2027"),payroll+" Access revoked."])
    expect(fromSource(text,"payroll")).toBeNull();
  for(const text of [invoice.replace("7928","9007199254740993"),invoice.replace("03-22","02-31")])
    expect(result.safeParse(fromSource(text,"invoice")).success).toBe(false);
});
