// Public teaching fixture. No bindings, credentials or access to tenant storage.
export function demoView() {
  return {
    company: "Sunrise Bakery · Sample data",
    role: "read-only demo",
    items: [{
      id: "sample", kind:"bill",
      title: "Metro Flour · MF-2291",
      state: "waiting", rev: 2,
      draft: "Can we defer payment until Monday’s settlement clears?",
      log: ["Thursday and Friday withdrawn after the repair expense."],
      history: [
        { rev: 1, bill: 8400000, cash: 21000000, reserve: 12000000,
          sources: ["Sample invoice MF-2291"], options: [
            {due:"2027-03-04",action:"Request approval for early payment",cutoff:"15:00"},
            {due:"2027-03-05",action:"Keep approved payment date",cutoff:"15:00"}
          ] },
        { rev: 2, bill: 8400000, cash: 15000000, reserve: 12000000,
          approvedRun:"2027-03-05", withdrawal: {reason:"Earlier options would breach payroll."}, sources: ["Sample repair receipt", "Sample payroll reserve"],
          options: [{due:"2027-03-08",action:"Ask for Monday",conditional:true,before:12500000,after:4100000}] }
      ]
    }]
  }
}
