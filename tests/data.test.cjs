const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const ts = require("typescript");
const vm = require("node:vm");
const root = path.resolve(__dirname, "..");
function load(file, mocks = {}) {
  const source = fs.readFileSync(path.join(root, file), "utf8");
  const js = ts.transpileModule(source, {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2022,
    },
  }).outputText;
  const mod = { exports: {} };
  vm.runInNewContext(js, {
    exports: mod.exports,
    module: mod,
    require: (n) => {
      if (n in mocks) return mocks[n];
      throw new Error("Mock missing: " + n);
    },
    console,
    Date,
    Set,
    Map,
    JSON,
    Number,
    String,
    Error,
    Promise,
    Intl,
  });
  return mod.exports;
}
const format = load("utils/format.ts");
function localFixture() {
  const values = new Map();
  const storage = {
    getItem: async (k) => values.get(k) || null,
    setItem: async (k, v) => {
      values.set(k, v);
    },
  };
  let next = 0;
  const local = load("services/local.ts", {
    "@react-native-async-storage/async-storage": { default: storage },
    "expo-crypto": { randomUUID: () => "id-" + ++next },
    "@/utils/format": format,
  });
  return { values, storage, local };
}
const legacy = {
  id: "old-1",
  nome: "Ana",
  valor: "1.250,50",
  descricao: "Lar doce lar",
  dataEntrega: "10/10/2026",
  dataCadastro: "07/10/2026",
  status: "Pendente",
  imagem: null,
};
test("Brazilian currency is parsed without rounding loss or silent malformed values", () => {
  assert.equal(format.parseMoney("1.250,50"), 1250.5);
  assert.equal(format.parseMoney("0,10"), 0.1);
  for (const v of ["-1", "1,234", "abc", "1.2.3", "Infinity"])
    assert.throws(() => format.parseMoney(v));
});
test("dates reject impossible days and preserve leap dates", () => {
  assert.equal(format.parseDate("29/02/2024"), "2024-02-29");
  assert.throws(() => format.parseDate("29/02/2026"));
  assert.throws(() => format.parseDate("31/04/2026"));
  assert.equal(format.parseDate(""), null);
  assert.equal(format.dateLabel("2026-10-07"), "07/10/2026");
});
test("legacy conversion preserves values, status, dates and photos", () => {
  const { local } = localFixture();
  const list = local.validateLegacy(
    JSON.stringify([
      legacy,
      { ...legacy, id: "old-2", status: "Entregue", imagem: "file://foto.jpg" },
    ]),
  );
  const data = local.convertLegacy(list);
  assert.equal(data.clientes.length, 1);
  assert.equal(data.pedidos.length, 2);
  assert.equal(data.pedidos[0].valor, 1250.5);
  assert.equal(data.pedidos[1].status, "Entregue");
  assert.equal(data.pedidos[1].imagem_local, "file://foto.jpg");
});
test("duplicates and malformed old records fail before conversion", () => {
  const { local } = localFixture();
  assert.throws(() => local.validateLegacy(JSON.stringify([legacy, legacy])));
  assert.throws(() =>
    local.validateLegacy(JSON.stringify([{ ...legacy, valor: "erro" }])),
  );
});
test("original backup remains immutable after v2 edits", async () => {
  const { values, local } = localFixture();
  const raw = JSON.stringify([legacy]);
  values.set("@pedidos", raw);
  const data = await local.readLocal();
  data.pedidos[0].descricao = "Editado";
  await local.writeLocal(data);
  assert.equal(values.get("@pedidos"), raw);
  assert.equal(values.get("@pedidos:backup:original"), raw);
  assert.equal((await local.readLocal()).pedidos[0].descricao, "Editado");
});
test("invalid local JSON is backed up and never overwritten", async () => {
  const { values, local } = localFixture();
  values.set("@pedidos", "{broken");
  await assert.rejects(local.readLocal());
  assert.equal(values.get("@pedidos:backup:original"), "{broken");
  assert.equal(values.has("@plaquinhas:v2"), false);
});
function migrationFixture() {
  const fixture = localFixture();
  fixture.values.set(
    "@pedidos",
    JSON.stringify([
      legacy,
      { ...legacy, id: "old-2", nome: "Bia", imagem: "file://missing.jpg" },
    ]),
  );
  const tables = { clientes: [], pedidos: [] };
  let failPhoto = true;
  const db = {
    from(table) {
      let filters = [];
      let operation = "read";
      let payload, options;
      const query = {
        select() {
          return query;
        },
        eq(k, v) {
          filters.push([k, v]);
          return query;
        },
        upsert(p, o) {
          operation = "upsert";
          payload = p;
          options = o;
          return query;
        },
        async single() {
          return execute(true);
        },
        async maybeSingle() {
          return execute(true);
        },
        then(resolve, reject) {
          return execute(false).then(resolve, reject);
        },
      };
      async function execute(single) {
        if (operation === "upsert") {
          const keys = options.onConflict.split(",");
          const existing = tables[table].find((x) =>
            keys.every((k) => x[k] === payload[k]),
          );
          if (!existing) tables[table].push({ ...payload });
          return { data: single ? existing || payload : null, error: null };
        }
        const rows = tables[table].filter((x) =>
          filters.every(([k, v]) => x[k] === v),
        );
        return { data: single ? rows[0] || null : rows, error: null };
      }
      return query;
    },
  };
  const migration = load("services/migration.ts", {
    "@react-native-async-storage/async-storage": { default: fixture.storage },
    "@/lib/supabase": { db: () => db },
    "./local": fixture.local,
    "./images": {
      uploadPhoto: async () => {
        if (failPhoto) throw new Error("missing");
        return "owner/photo.jpg";
      },
      persistLocalPhoto: async (p) => p.uri,
    },
    "@/types/models": {
      statuses: ["Novo", "Em produção", "Pronto", "Entregue", "Cancelado"],
    },
    "@/utils/format": format,
  });
  return {
    ...fixture,
    tables,
    migration,
    repair: () => {
      failPhoto = false;
    },
  };
}
test("partial migration resumes without duplicating and preserves backup", async () => {
  const f = migrationFixture();
  await assert.rejects(f.migration.migrate("owner", () => {}));
  assert.equal(f.tables.pedidos.length, 1);
  assert.equal(f.values.has("@plaquinhas:migration:done"), false);
  assert.ok(f.values.get("@pedidos"));
  assert.ok(f.values.get("@plaquinhas:migration:snapshot"));
  f.repair();
  await f.migration.migrate("owner", () => {});
  assert.equal(f.tables.pedidos.length, 2);
  assert.equal(f.tables.clientes.length, 2);
  assert.ok(f.values.get("@plaquinhas:migration:done"));
  await f.migration.migrate("owner", () => {});
  assert.equal(f.tables.pedidos.length, 2);
});
test("migration cannot silently import the same device into another account", async () => {
  const f = migrationFixture();
  await assert.rejects(f.migration.migrate("owner", () => {}));
  await assert.rejects(
    f.migration.migrate("another", () => {}),
    /outra conta/,
  );
  assert.equal(f.tables.pedidos.length, 1);
});
test("missing photo can be replaced in snapshot with prior backup preserved", async () => {
  const f = migrationFixture();
  await assert.rejects(f.migration.migrate("owner", () => {}));
  const photos = await f.migration.migrationPhotos();
  await f.migration.replaceMigrationPhoto("owner", photos[0].id, {
    uri: "file://repaired.jpg",
  });
  const snapshot = JSON.parse(f.values.get("@plaquinhas:migration:snapshot"));
  assert.equal(snapshot.pedidos[1].imagem_local, "file://repaired.jpg");
  assert.ok([...f.values.keys()].some((k) => k.includes(":before-photo:")));
  assert.ok(f.values.get("@pedidos").includes("missing.jpg"));
});
