// The adapter owns the storage medium. Gameplay never needs a browser or a file handle.
export class SaveSlots {
  constructor(storage, validate) {
    this.storage = storage;
    this.validate = validate;
  }

  key(slot) {
    if (!["jornada-1", "jornada-2", "jornada-3", "laboratorio", "laboratorio-marco"].includes(slot))
      throw new RangeError("Slot desconhecido");
    return "projeto-r-js-v1-" + slot;
  }

  save(slot, state) {
    const key = this.key(slot);
    this.validate(state);
    const data = JSON.stringify({ version: 1, state });
    this.storage.setItem(key, data);
  }

  has(slot) {
    return this.storage.getItem(this.key(slot))!=null;
  }

  load(slot) {
    const raw = this.storage.getItem(this.key(slot));
    if (raw == null) return null;
    const data = JSON.parse(raw);
    if (data?.version !== 1) throw new Error("Versão de save incompatível");
    this.validate(data.state);
    return data.state;
  }
}

export class MemoryStorage {
  #values = new Map();
  getItem(key) { return this.#values.get(key) ?? null; }
  setItem(key, value) { this.#values.set(key, value); }
}
