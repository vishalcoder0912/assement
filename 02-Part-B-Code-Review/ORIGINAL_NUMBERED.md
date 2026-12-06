# Original code transcription for review

Transcribed from PDF pages 5–6 with blank lines normalized; line numbers below refer to this transcription, not PDF page numbering. The original PDF is authoritative. This is intentionally defective code, not the corrected implementation.

```text
01 | type Fill = {
02 |  id: string;
03 |  symbol: string; // e.g. 'NIFTY 29DEC 24000 CE' or 'BANKNIFTY 30DEC 52000 PE'
04 |  side: 'BUY' | 'SELL';
05 |  lots: number;
06 |  price: number; // premium per unit
07 |  time: string; // from broker API e.g. '2026-12-01T09:20:15+05:30'
08 | };
09 | type Position = { symbol: string; qty: number; avgPrice: number; realised: number };
10 | const LOT_SIZE = 75;
11 | const BROKERAGE_PER_ORDER = 20; // rupees
12 | const STT_RATE = 0.001; // illustrative rate on premium turnover
13 | export function buildPositions(fills: Fill[]): Map<string, Position> {
14 |  const positions = new Map<string, Position>();
15 |  for (const f of fills) {
16 |    const qty = f.lots * LOT_SIZE;
17 |    const signed = f.side === 'BUY' ? qty : -qty;
18 |    const pos = positions.get(f.symbol) ?? { symbol: f.symbol, qty: 0, avgPrice: 0, realised: 0 };
19 |    if (pos.qty === 0 || Math.sign(pos.qty) === Math.sign(signed)) {
20 |      // opening or adding to a position
21 |      pos.avgPrice = (pos.avgPrice + f.price) / 2;
22 |      pos.qty += signed;
23 |    } else {
24 |      // reducing a position
25 |      const closing = Math.min(Math.abs(signed), Math.abs(pos.qty));
26 |      pos.realised += (f.price - pos.avgPrice) * closing;
27 |      pos.qty += signed;
28 |    }
29 |    positions.set(f.symbol, pos);
30 |  }
31 |  return positions;
32 | }
33 | export function dayPnl(fills: Fill[], ltp: Record<string, number>) {
34 |  const positions = buildPositions(fills);
35 |  let realised = 0;
36 |  let unrealised = 0;
37 |  let charges = 0;
38 |  for (const p of positions.values()) {
39 |    realised += p.realised;
40 |    unrealised += (ltp[p.symbol] - p.avgPrice) * p.qty;
41 |  }
42 |  for (const f of fills) {
43 |    const turnover = f.price * f.lots;
44 |    charges += BROKERAGE_PER_ORDER;
45 |    charges += turnover * STT_RATE;
46 |  }
47 |  const total = realised + unrealised - charges;
48 |  return {
49 |    realised: Math.round(realised),
50 |    unrealised: Math.round(unrealised),
51 |    charges: Math.round(charges),
52 |    total: Math.round(total),
53 |  };
54 | }
```
