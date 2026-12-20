// One partial fill from tests/support/finance_settlement.rs. The independent
// model in tests/finance_settlement_model.rs checks both the minimum due and
// the full payment. The interactive quote below uses a different pool.
export const fill = { sold: 100, minimum: 234, input: 50, paid: 249 } as const;
