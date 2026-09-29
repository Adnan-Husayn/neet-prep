import type { OpenSqlite } from './collection';

/**
 * Opens an SQLite file in memory with sql.js (WebAssembly). Loaded only when
 * the user imports an .apkg, so it never weighs on the normal app start.
 */
export const openSqliteBrowser: OpenSqlite = async (bytes) => {
  const [{ default: initSqlJs }, { default: wasmUrl }] = await Promise.all([
    import('sql.js'),
    import('sql.js/dist/sql-wasm.wasm?url'),
  ]);
  const SQL = await initSqlJs({ locateFile: () => wasmUrl });
  const db = new SQL.Database(bytes);
  return {
    all(sql) {
      const res = db.exec(sql)[0];
      if (!res) return [];
      return res.values.map((v) => Object.fromEntries(res.columns.map((c, i) => [c, v[i]])));
    },
    close() {
      db.close();
    },
  };
};
