import { describe, it, expect } from "vitest";
import { computeLoan, maxAmountForLevel, allowedAmounts, nextTrustLevel } from "./loan";

describe("règles Flash Pret", () => {
  it("50 $ à 25 % donne 12,50 $ d'intérêts et 62,50 $ au total", () => {
    const r = computeLoan(50);
    expect(r.interest).toBe(12.5);
    expect(r.total).toBe(62.5);
  });
  it("les frais de dossier sont de 560 FC", () => {
    expect(computeLoan(5).feeCdf).toBe(560);
  });
  it("barème des niveaux 1 à 6", () => {
    expect([1, 2, 3, 4, 5, 6].map(maxAmountForLevel)).toEqual([5, 10, 20, 50, 100, 200]);
  });
  it("un nouveau client (niveau 1) ne peut emprunter que 5 $", () => {
    expect(allowedAmounts(1)).toEqual([5]);
  });
  it("remboursement à temps : +1 niveau, plafonné à 6", () => {
    expect(nextTrustLevel(1, true)).toBe(2);
    expect(nextTrustLevel(6, true)).toBe(6);
  });
  it("remboursement en retard : -1 niveau, minimum 1", () => {
    expect(nextTrustLevel(3, false)).toBe(2);
    expect(nextTrustLevel(1, false)).toBe(1);
  });
});
