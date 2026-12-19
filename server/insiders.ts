import { XMLParser } from "fast-xml-parser";
import { finite } from "../src/engine.ts";
const codes = {
  P: "Purchase · market or private",
  S: "Sale · market or private",
  A: "Award or grant",
  M: "Exercise or conversion",
  F: "Tax or exercise payment",
  G: "Gift",
  C: "Conversion",
  D: "Disposition to issuer",
};
export function ownership(xml: string, cik: number, at: string) {
  let doc = new XMLParser({ processEntities: false }).parse(
    xml,
  )?.ownershipDocument;
  if (
    !doc ||
    +doc.issuer?.issuerCik !== cik ||
    String(doc.documentType) !== "4"
  )
    return;
  let owner = [doc.reportingOwner].flat();
  let transactions = [
    doc.nonDerivativeTable?.nonDerivativeTransaction,
    doc.derivativeTable?.derivativeTransaction,
  ]
    .flat()
    .filter(Boolean);
  let details = transactions.slice(0, 40).map((x) => {
    let code = x.transactionCoding?.transactionCode,
      amount = x.transactionAmounts?.transactionShares?.value,
      price = x.transactionAmounts?.transactionPricePerShare?.value;
    return {
      code,
      label: codes[code] || "Other",
      amount: finite(amount) ? amount : null,
      price: finite(price) ? price : null,
      date: x.transactionDate?.value,
      security: String(x.securityTitle?.value || "Unspecified"),
    };
  });
  if (!details.length) return;
  return {
    at,
    plan: !!Number(doc.aff10b5One),
    owners: owner
      .map((x) =>
        [
          x?.reportingOwnerId?.rptOwnerName,
          x?.reportingOwnerRelationship?.officerTitle,
        ]
          .filter(Boolean)
          .join(" · "),
      )
      .join(", "),
    details,
  };
}
