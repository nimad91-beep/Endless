class Shop {
  static items = [
    { id: 'hop', name: 'Long Hop', detail: 'Stay airborne 25% longer.', price: 72 },
    { id: 'magnet', name: 'Coin Magnet', detail: 'Collect from adjacent lanes.', price: 180 },
    { id: 'shield', name: 'Crash Shield', detail: 'Survive one obstacle hit.', price: 12, temporary: true },
    { id: 'double', name: 'Double Coins', detail: 'Bank twice as many coins.', price: 20, temporary: true },
  ];

  constructor(saved) {
    this.balance = Number.isSafeInteger(saved?.balance) && saved.balance > 0 ? saved.balance : 0;
    this.owned = {};
    for (const { id } of Shop.items) this.owned[id] = saved?.owned?.[id] === true;
  }

  buy(id) {
    const item = Shop.items.find((entry) => entry.id === id);
    if (!item || this.owned[id] || item.price > this.balance) return false;
    this.balance -= item.price;
    this.owned[id] = true;
    return true;
  }

  // Snapshot equipment only when a new ride starts. Resuming keeps the same ride.
  equip() {
    const equipment = { ...this.owned };
    for (const item of Shop.items) {
      if (item.temporary) this.owned[item.id] = false;
    }
    return equipment;
  }
}
if (typeof module !== 'undefined') module.exports = Shop;
