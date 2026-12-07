/* Base de données locale de démonstration.
   Attention : localStorage n'est pas SQLite et n'est pas adapté à la production. */
const DB = {
  keys: ["vehicles", "passengers", "flights", "reservations", "payments", "activities"],
  get(table) {
    if (!this.keys.includes(table)) return [];
    try {
      const value = JSON.parse(localStorage.getItem("mt_" + table) || "[]");
      return Array.isArray(value) ? value : [];
    } catch (error) {
      console.error("Lecture impossible pour", table, error);
      return [];
    }
  },
  save(table, data) {
    if (!this.keys.includes(table)) throw new Error("Table inconnue : " + table);
    localStorage.setItem("mt_" + table, JSON.stringify(data));
  },
  add(table, item) {
    const data = this.get(table);
    const record = { ...item, id: (crypto.randomUUID ? crypto.randomUUID() : String(Date.now()) + Math.random()), createdAt: new Date().toISOString() };
    data.push(record);
    this.save(table, data);
    this.activity("Ajout : " + table);
    return record;
  },
  remove(table, id) {
    this.save(table, this.get(table).filter(item => item.id !== id));
    this.activity("Suppression : " + table);
  },
  activity(message) {
    const items = this.get("activities");
    items.unshift({ message, date: new Date().toLocaleString("fr-FR") });
    this.save("activities", items.slice(0, 30));
  },
  replaceAll(data) {
    this.keys.forEach(key => this.save(key, Array.isArray(data[key]) ? data[key] : []));
  }
};
