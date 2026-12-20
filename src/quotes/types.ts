import type { z } from "zod";
import type { bookSchema, quoteSchema } from "./schema.js";
import type { price } from "./pricing.js";

export type ContractorBook = z.infer<typeof bookSchema>;
export type Quotation = z.infer<typeof quoteSchema>;
export type Service = ContractorBook["services"][number];
export type Customer = ContractorBook["customers"][number];
export type QuotationItem = Quotation["items"][number];
export type QuotationTotals = ReturnType<typeof price>;
export type QuotationStatus = "Draft" | "Shared" | "Accepted" | "Rejected" | "Expired";
export type Revision = { id: string; version: number; number: string; issued: boolean; data: Quotation };
