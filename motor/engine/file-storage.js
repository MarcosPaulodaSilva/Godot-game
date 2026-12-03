import { mkdirSync, readFileSync, writeFileSync, renameSync, rmSync } from "node:fs";
import { join } from "node:path";
import { randomUUID } from "node:crypto";

// Stored in a caller-selected directory. Replace only after writing a complete record.
export class FileStorage {
  constructor(directory) {
    mkdirSync(directory, { recursive: true });
    this.directory = directory;
  }
  path(key) {
    if (!/^[a-z0-9-]+$/.test(key)) throw new Error("Nome de arquivo inválido");
    return join(this.directory, key + ".json");
  }
  getItem(key) {
    try { return readFileSync(this.path(key), "utf8"); }
    catch (error) { if (error.code === "ENOENT") return null; throw error; }
  }
  setItem(key, value) {
    const dest = this.path(key);
    const tmp = dest + "." + randomUUID() + ".tmp";
    try {
      writeFileSync(tmp, value, { flag: "wx" });
      renameSync(tmp, dest);
    } finally { rmSync(tmp, { force: true }); }
  }
}
