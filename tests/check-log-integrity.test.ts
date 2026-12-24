import { describe, expect, it } from "vitest";
// @ts-expect-error The Node script exports its pure integrity checks for tests.
import { inspectLog, parseExceptions } from "../scripts/check-log-integrity.mjs";

describe("check-log-integrity", () => {
  it("accepts a missing SHA only when it has a documented exception", () => {
    const exceptions = parseExceptions("| `2fde12e` | temporary verification commit |");
    const result = inspectLog("Commit comparison `2fde12e`", [], exceptions);
    expect(result.accepted).toEqual([["2fde12e", "temporary verification commit"]]);
    expect(result.missing).toEqual([]);
  });

  it("checks numeric-only SHA references as well", () => {
    const result = inspectLog("Commit `1234567`", [], new Map());
    expect(result.missing).toEqual(["1234567"]);
  });

  it("fails for a missing SHA without an exception", () => {
    const result = inspectLog("Commit `abc1234`", [], new Map());
    expect(result.accepted).toEqual([]);
    expect(result.missing).toEqual(["abc1234"]);
  });
});

