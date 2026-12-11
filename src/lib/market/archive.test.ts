import { describe, expect, it } from "vitest";
import { archiveUrls, readEquityReport, readIndexReport, toMarketQuote } from "./archive";

const indexReport = [
  "Index Name,Index Date,Open Index Value,High Index Value,Low Index Value,Closing Index Value,Points Change,Change(%),Volume",
  "Nifty 50,11-12-2026,25590.35,25953.9,25549.9,25921.8,202.35,.79,295644523",
  "Nifty IT,10-12-2026,34100,34490,33960,34191.6,-303.5,-.88,37627393",
  "Nifty Bank,11-12-2026,not-a-price,64639.85,63439.95,64552.9,683.35,1.07,249429492",
].join("\n");

const equityReport = [
  "SYMBOL, SERIES, DATE1, PREV_CLOSE, OPEN_PRICE, HIGH_PRICE, LOW_PRICE, LAST_PRICE, CLOSE_PRICE, AVG_PRICE, TTL_TRD_QNTY",
  "TCS, EQ, 11-Dec-2026, 2670.1, 2661.6, 2692.9, 2634.9, 2648, 2646.6, 2651, 2690706",
  "TCS, BE, 11-Dec-2026, 2000, 1990, 2000, 1980, 1990, 1990, 1990, 1000",
  "INFY, EQ, 11-Dec-2026, 1228, 1210, 1229, 1199, 1205, 1204, 1208, 12000000",
].join("\n");

describe("NSE closing reports", () => {
  it("derives the previous close and skips malformed or misdated index rows", () => {
    const bars = readIndexReport(indexReport, "2026-12-11");
    expect(Object.keys(bars)).toEqual(["NIFTY"]);
    expect(bars.NIFTY?.slice(0, 3)).toEqual(["2026-12-11", 25921.8, 25719.45]);
    expect(archiveUrls("2026-12-11").index).toMatch(/ind_close_all_11122026\.csv$/);
  });

  it("keeps the requested regular-market symbols and uses the published close", () => {
    const bars = readEquityReport(equityReport, "2026-12-11", new Set(["TCS"]));
    expect(Object.keys(bars)).toEqual(["TCS"]);
    expect(toMarketQuote("TCS", [bars.TCS!])).toMatchObject({
      close: 2646.6, previousClose: 2670.1, change: -23.5, volume: 2690706,
      history: [{ date: "2026-12-11", close: 2646.6 }],
    });
  });

  it("handles an archive outage without producing artificial quotes", () => {
    expect(readIndexReport("<html>Unavailable</html>", "2026-12-11")).toEqual({});
    expect(toMarketQuote("TCS", [])).toBeNull();
  });
});
