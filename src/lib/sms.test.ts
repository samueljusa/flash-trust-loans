import { describe, expect, it } from "vitest";
import { afficherRdc, normaliserRdc, numeroVersement, operateurRdc } from "./numeros";
import { etapeRappel, joursDeRetard, smsSimple, texteRappel, texteVersement } from "./sms-textes";

const SIMPLE = /^[\n\r @£$¥èéùìòÅå_ÆæßÉ!"#¤%&'()*+,\-./0-9:;<=>?A-ZÄÖÑÜ§a-zäöñüà]*$/;

describe("numéros RDC", () => {
  it("toutes les écritures donnent le même numéro", () => {
    for (const n of ["+243 84 123 4567", "0841234567", "841234567", "00243841234567", "243841234567"]) expect(normaliserRdc(n)).toBe("243841234567");
    for (const n of ["", null, "12345", "0541234567", "+237652000000"]) expect(normaliserRdc(n)).toBeNull();
    expect(afficherRdc("0841234567")).toBe("+243 84 123 4567");
    for (const n of ["0801234567", "0841234567", "0851234567", "0891234567"]) expect(operateurRdc(n)).toBe("Orange Money");
    expect(normaliserRdc("080 123 45 67")).toBe("243801234567");
  });
  it("le numéro choisi dans la demande passe avant celui du dossier", () => {
    const p = { phone: "0811111111", mobile_money_number: "0841234567" };
    expect(numeroVersement({ payout_number: "+243971234567" }, p)).toBe("243971234567");
    expect(numeroVersement({ payout_number: null }, p)).toBe("243841234567");
    expect(numeroVersement({}, { phone: "0811111111" })).toBe("243811111111");
  });
});

describe("rappels par SMS", () => {
  it("compte les jours au calendrier de Kinshasa", () => {
    const e = "2026-12-30T22:30:00Z"; // 23 h 30 à Kinshasa, le 30
    expect(joursDeRetard(e, new Date("2026-12-28T08:00:00Z"))).toBe(-2);
    expect(joursDeRetard(e, new Date("2026-12-30T08:00:00Z"))).toBe(0);
    expect(joursDeRetard(e, new Date("2026-12-31T08:00:00Z"))).toBe(1);
    expect(joursDeRetard("2026-12-30T23:30:00Z", new Date("2026-12-31T08:00:00Z"))).toBe(0);
  });
  it("choisit la dernière étape atteinte et s'arrête à 45 jours", () => {
    expect([-3, -2, -1, 0, 1, 4, 6, 13, 29, 45, 46].map(etapeRappel)).toEqual([null, -2, -2, 0, 1, 3, 5, 7, 21, 30, null]);
  });
  it("reste en caractères simples et court", () => {
    const e = "2026-12-30T10:00:00Z";
    const textes = [
      texteVersement({ prenom: "Zoë 😀 Marie", montant: 14000, reference: "MP240611.1234.A12345", reste: 20560, echeance: e, numero: "243971234567" }),
      ...[-2, -1, 0, 1, 7].map((retard) => texteRappel({ prenom: "Benoît", reste: 1120000, echeance: e, retard })),
    ];
    for (const t of textes) { expect(t).toMatch(SIMPLE); expect(t.length).toBeLessThanOrEqual(160); }
    expect(textes[0]).toContain("14 000 FC");
    expect(textes[4]).toContain("1 120 000 FC");
    expect(smsSimple("l’œuvre")).toBe("l'oeuvre");
  });
});
