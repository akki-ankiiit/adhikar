import { it, expect } from "vitest";
import { store } from "./store.js";
import { newQuote } from "../src/quotes/catalog.js";
const a = { id: "A", role: "contractor" },
  b = { id: "B", role: "contractor" };
it("enforces ownership, roles, snapshots, state transitions and document cleanup", async () => {
  const db = store(":memory:");
  const id = "abcdefgh";
  const { book } = await db.run(a, "list");
  const data = newQuote(book);
  data.customer.name = "New customer";
  data.profile.business = "Contractor A";
  data.items = [{ ...book.services[0], qty: "500" }];
  await expect(db.run({ ...a, role: "architect" }, "list")).rejects.toThrow();
  await db.run(a, "new", { id, data });
  await expect(db.run(b, "get", { id })).rejects.toThrow();
  await expect(db.run(a, "Accepted", { id, version: 1 })).rejects.toThrow();
  await expect(
    db.run(a, "issue", { id, version: 1, bookVersion: 0 }, async () => {
      throw Error("fail");
    }),
  ).rejects.toThrow();
  expect((await db.run(a, "get", { id })).issued).toBe(false);
  const file = Buffer.from("private");
  const issue = () => db.run(a, "issue", { id, version: 1, bookVersion: 0 }, async () => file);
  const results = await Promise.allSettled([issue(), issue()]);
  expect(results.filter((r) => r.status === "fulfilled")).toHaveLength(1);
  await expect(db.run(b, "pdf", { id })).rejects.toThrow();
  expect(Buffer.from(await db.run(a, "pdf", { id }))).toEqual(file);
  await db.run(a, "Shared", { id, version: 2 });
  const list = await db.run(a, "list");
  expect(list.quotes[0].status).toBe("Shared");
  expect(list.book.customers).toHaveLength(1);
  list.book.services[0].rate = "77";
  list.book.profile.business = "Changed";
  await db.run(a, "book", { data: list.book, version: list.version });
  const saved = await db.run(a, "get", { id });
  expect(saved.data.items[0].rate).toBe("130");
  expect(saved.data.profile.business).toBe("Contractor A");
  expect((await db.run(b, "list")).book.services[0].rate).toBe("130");
  await expect(db.run(a, "save", { id, data, version: 3 })).rejects.toThrow();
  await db.run(a, "delete", { id, version: 3 });
  await expect(db.run(a, "pdf", { id })).rejects.toThrow();
  db.close();
});
it("reserves unique numbers, retries creation idempotently and rejects stale saves", async () => {
  const db = store(":memory:");
  const { book } = await db.run(a, "list");
  const data = newQuote(book);
  const create = (i) => db.run(a, "new", { id: "draft-id-" + i, data });
  const rows = await Promise.all(Array.from({ length: 60 }, (_, i) => create(i)));
  expect(new Set(rows.map((x) => x.number)).size).toBe(60);
  expect(await create(1)).toMatchObject(rows[1]);
  const save = () => db.run(a, "save", { id: "draft-id-1", version: 1, data });
  await save();
  await expect(save()).resolves.toEqual({ version: 2 });
  data.customer.name = "Different";
  await expect(save()).rejects.toThrow("Another save");
  db.close();
});
