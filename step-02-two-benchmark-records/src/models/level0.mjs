// Direct requests use a fixed intent vocabulary. No external inference.
const plans = new Map([
  [
    "What is my opening balance?",
    "opening"
  ],
  [
    "What is due this week, and can I cover payroll?",
    "payroll"
  ],
  [
    "Which Metro Flour invoice is due?",
    "invoice"
  ],
  [
    "What is still open for the close?",
    "close"
  ],
  [
    "When is the card settlement expected?",
    "forecast"
  ],
  [
    "What is the transfer cutoff?",
    "cutoff"
  ],
  [
    "What changed in the Metro Flour terms?",
    "terms"
  ],
  [
    "What currency and due date does Gulf Pack use?",
    "currency"
  ],
  [
    "Does payroll still fit after the repair if I pay Metro Flour this week?",
    "repair"
  ],
  [
    "What is the current balance?",
    "balance"
  ]
]);
export function intentFor(question) {
  const intent = plans.get(question);
  if (!intent) throw Error("Unknown request");
  return intent;
}
