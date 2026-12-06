// The adapter owns the storage medium. Gameplay never needs a browser or a file handle.
export class SaveSlots {
  constructor(storage, validate) {
    this.storage = storage;
    this.validate = validate;
    this.recovered = null;
  }

  key(slot) {
    if (!["jornada-1", "jornada-2", "jornada-3", "laboratorio", "laboratorio-marco"].includes(slot))
      throw new RangeError("Slot desconhecido");
    return "projeto-r-js-v1-" + slot;
  }

  decode(raw) {
    const data=JSON.parse(raw);
    if (data?.version===undefined) throw new Error("Save incompleto");
    if (data?.version!==1) {
      const error=new Error("Versão de save incompatível");
      error.code="SAVE_VERSION";
      throw error;
    }
    this.validate(data.state);
    return data.state;
  }

  save(slot,state) {
    const key=this.key(slot);
    this.validate(state);
    const data=JSON.stringify({version:1,state});
    const previous=this.storage.getItem(key);
    if (previous===data) {this.recovered=null;return;}
    if (previous!=null) {
      let valid=true;
      try {
        this.decode(previous);
      } catch (error) {
        if (error.code==="SAVE_VERSION") throw error;
        valid=false;
      }
      if (valid) this.storage.setItem(key+"-backup",previous);
    }
    this.storage.setItem(key,data);
    this.recovered=null;
  }

  has(slot) {
    const key=this.key(slot);
    return this.storage.getItem(key)!=null || this.storage.getItem(key+"-backup")!=null;
  }

  // Reads a slot for the menu without loading it or marking a recovery. Null when empty.
  peek(slot) {
    const key=this.key(slot);
    for (const raw of [this.storage.getItem(key),this.storage.getItem(key+"-backup")]) {
      if (raw==null) continue;
      try {return this.decode(raw);} catch { /* the next copy may still be readable */ }
    }
    if (this.has(slot)) throw new Error("Save ilegível");
    return null;
  }

  load(slot) {
    const key=this.key(slot);
    this.recovered=null;
    const raw=this.storage.getItem(key);
    let primaryError;
    if (raw!=null) {
      try {return this.decode(raw);} catch (error) {
        if (error.code==="SAVE_VERSION") throw error;
        primaryError=error;
      }
    }
    const backup=this.storage.getItem(key+"-backup");
    if (backup==null) {
      if (primaryError) throw primaryError;
      return null;
    }
    try {
      const state=this.decode(backup);
      this.recovered=slot;
      return state;
    } catch (error) {
      throw primaryError??error;
    }
  }
}

export class MemoryStorage {
  #values = new Map();
  getItem(key) { return this.#values.get(key) ?? null; }
  setItem(key, value) { this.#values.set(key, value); }
}
