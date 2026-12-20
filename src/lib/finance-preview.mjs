// Offline examples only. Same units and rounding as examples/finance_client/quote.rs.
// The 500 CKB pool and the 12-fill channel replay are separate private fixtures
// in docs/reports/0.36/DEFI_FIBER_RFQ.md.
const reserve = 50000000000n;
const tokens = 500000n;

export function poolQuote(ckb, feeBps) {
  if (!Number.isInteger(ckb) || ckb < 1 || ckb > 250 || ![0, 30, 1000].includes(feeBps)) {
    throw new RangeError("Invalid sample trade");
  }
  const effective = BigInt(ckb) * 100000000n * BigInt(10000 - feeBps);
  return Number(tokens * effective / (reserve * 10000n + effective));
}

export function poolAfterSwap(ckb) {
  const received = poolQuote(ckb, 30);
  return {
    received,
    ckb: Number(reserve / 100000000n) + ckb,
    tokens: Number(tokens) - received,
  };
}

export function channelBalances(fills) {
  if (!Number.isInteger(fills) || fills < 0 || fills > 12) throw new RangeError("Invalid fill count");
  const paid = 10 * fills;
  const delivered = 995896767 * fills;
  return {
    traderCkb: 19680 - paid,
    makerCkb: 220 + paid,
    traderTokens: 9871580343 + delivered,
    makerTokens: 15128419657 - delivered,
  };
}
