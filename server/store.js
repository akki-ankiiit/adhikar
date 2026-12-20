import { imageSize } from "image-size";
import { DatabaseSync } from "node:sqlite";
import { readFileSync } from "node:fs";
import { initial, today } from "../src/quotes/catalog.js";
import { bookSchema, checkBook, quoteSchema, validate } from "../src/quotes/schema.js";
import { requireValue, price } from "../src/quotes/pricing.js";
const json = JSON.stringify;
function checkImages({ profile }) {
  for (const url of [profile.logo, profile.signature, profile.stamp]) {
    if (!url) continue;
    try {
      const { width, height, type } = imageSize(Buffer.from(url.split(",")[1], "base64"));
      requireValue(
        width > 0 &&
          height > 0 &&
          width * height <= 4000000 &&
          url.startsWith(`data:image/${type === "jpg" ? "jpeg" : type};`),
        "Unsupported image",
      );
    } catch {
      throw Error("Invalid branding image. Upload a smaller PNG, JPEG or WebP file.");
    }
  }
}

// An incomplete draft is valid to save. Don't silently price missing inputs at zero.
function draft(data) {
  const q = quoteSchema.parse(data);
  checkImages(q);
  let estimate = null;
  if (q.items.length)
    try {
      estimate = price(q).total;
    } catch {
      /* Recompute when completed. */
    }
  return json({ ...q, estimate });
}

export function store(file) {
  const db = new DatabaseSync(file);
  db.exec(readFileSync(new URL("001-quotations.sql", import.meta.url), "utf8"));
  return {
    close: () => db.close(),
    async run(user, action, { id = "", version, data, bookVersion } = {}, render) {
      requireValue(user?.role === "contractor" && user.id, "Contractor access required.");
      const owner = user.id;
      const sql = (s, ...args) => db.prepare(s).run(...args);
      const transaction = (fn) => {
        db.exec("BEGIN IMMEDIATE");
        try {
          const result = fn();
          db.exec("COMMIT");
          return result;
        } catch (e) {
          db.exec("ROLLBACK");
          throw e;
        }
      };
      const guard = (ok) => requireValue(ok, "Another save changed this record. Reload before continuing.");
      const account = () => db.prepare("SELECT * FROM contractors WHERE owner=?").get(owner);
      if (!account()) sql("INSERT OR IGNORE INTO contractors(owner,book) VALUES(?,?)", owner, json(initial(user)));
      const read = () => {
        const r = db.prepare("SELECT * FROM quotations WHERE owner=? AND id=?").get(owner, id);
        requireValue(r, "Quotation not found.");
        return r;
      };
      const bookSave = (book, v) => {
        checkImages(book);
        checkBook(book);
        guard(
          sql("UPDATE contractors SET book=?,version=version+1 WHERE owner=? AND version=?", json(book), owner, v)
            .changes,
        );
        return { version: v + 1 };
      };
      if (action === "count")
        return db.prepare("SELECT count(*) AS count FROM quotations WHERE owner=?").get(owner);
      if (action === "list")
        return transaction(() => {
          const a = account();
          const quotes = db
            .prepare(
              `SELECT id,number,version,status,archived,reusable,created,totals IS NOT NULL issued,
    json_extract(snapshot,'$.customer.name') name,json_extract(snapshot,'$.customer.id') customerId,json_extract(snapshot,'$.site.name') project,json_extract(snapshot,'$.valid') valid,json_extract(snapshot,'$.date') date,coalesce(json_extract(totals,'$.total'),json_extract(snapshot,'$.estimate')) total FROM quotations WHERE owner=? ORDER BY rowid DESC`,
            )
            .all(owner);
          for (const q of quotes)
            if (q.issued && ["Draft", "Shared"].includes(q.status) && q.valid < today()) q.status = "Expired";
          return { book: JSON.parse(a.book), version: a.version, quotes };
        });
      if (action === "book") return bookSave(bookSchema.parse(data), version);
      if (action === "rates") {
        const q = quoteSchema.parse(data);
        checkImages(q);
        validate(q, true);
        return render(q, null, null);
      }
      if (action === "new")
        return transaction(() => {
          const q = quoteSchema.parse(data);
          const a = account();
          requireValue(/^[a-zA-Z0-9-]{8,80}$/.test(id), "Invalid draft ID.");
          const existing = db
            .prepare("SELECT number,version FROM quotations WHERE owner=? AND id=?")
            .get(owner, id);
          if (existing) return existing;
          const number = `${JSON.parse(a.book).settings.prefix.toUpperCase()}-${today().slice(0, 4)}-${String(a.sequence + 1).padStart(4, "0")}`;
          sql("UPDATE contractors SET sequence=sequence+1 WHERE owner=?", owner);
          sql(
            "INSERT INTO quotations(owner,id,number,created,snapshot) VALUES(?,?,?,?,?)",
            owner,
            id,
            number,
            today(),
            draft(q),
          );
          return { number, version: 1 };
        });
      const row = read(),
        q = JSON.parse(row.snapshot);
      if (action === "get")
        return {
          data: q,
          version: row.version,
          number: row.number,
          issued: !!row.totals,
          total: row.totals ? JSON.parse(row.totals).total : q.estimate,
        };
      if (action === "pdf") {
        const doc = db.prepare("SELECT pdf FROM documents WHERE owner=? AND id=?").get(owner, id);
        requireValue(doc, "Generate the PDF first.");
        return doc.pdf;
      }
      // A request may commit even if the network loses the response. Only acknowledge
      // a replay if it is exactly the last state already committed for this owner.
      if (row.version === version + 1) {
        if (action === "issue" && row.totals && row.status === "Draft") return { version: row.version };
        if (action === "save" && !row.totals && row.snapshot === draft(data)) return { version: row.version };
      }
      guard(row.version === version);
      const update = (set, ...args) => {
        guard(
          sql(
            `UPDATE quotations SET ${set},version=version+1 WHERE owner=? AND id=? AND version=?`,
            ...args,
            owner,
            id,
            version,
          ).changes,
        );
        return { version: version + 1 };
      };
      if (action === "delete") {
        guard(sql("DELETE FROM quotations WHERE owner=? AND id=? AND version=?", owner, id, version).changes);
        return { ok: true };
      }
      if (action === "archive") return update("archived=1-archived");
      if (action === "template") return update("reusable=1-reusable");
      if (["Shared", "Accepted", "Rejected"].includes(action)) {
        requireValue(row.totals, "Generate the PDF first.");
        requireValue(
          q.valid >= today() && ["Shared", "Draft"].includes(row.status),
          "This quotation is closed or expired. Create a revision.",
        );
        return update("status=?", action);
      }
      requireValue(!row.totals, "Issued quotation is locked. Create a revision.");
      if (action === "save") return update("snapshot=?", draft(data));
      requireValue(["preview", "issue"].includes(action), "Unknown action.");
      const totals = validate(q);
      const pdf = await render(q, row.number, totals);
      if (action === "preview") return pdf;
      return transaction(() => {
        const a = account();
        guard(a.version === bookVersion);
        const b = JSON.parse(a.book);
        const customer = { ...q.customer, id: q.customer.id || id };
        if (!b.customers.some((c) => c.id === customer.id)) {
          requireValue(
            !b.customers.some(
              (c) =>
                (customer.mobile &&
                  c.mobile?.replace(/\D/g, "").slice(-10) === customer.mobile.replace(/\D/g, "").slice(-10)) ||
                (customer.email && c.email?.toLowerCase() === customer.email.toLowerCase()),
            ),
            "Use the matching saved customer.",
          );
          b.customers.push(customer);
        }
        for (const s of b.services) if (q.items.some((i) => i.id === s.id)) s.recent = new Date().toISOString();
        bookSave(b, a.version);
        q.customer = customer;
        sql("INSERT INTO documents VALUES(?,?,?)", owner, id, pdf);
        return update("snapshot=?,totals=?", json(q), json(totals));
      });
    },
  };
}
