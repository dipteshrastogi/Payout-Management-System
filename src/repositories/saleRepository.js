const { SALE_STATUS } = require("../constants");

class SaleRepository {
  constructor(db) {
    this.db = db;
  }

  nextId() {
    return this.db.nextId("sale");
  }

  findById(saleId) {
    return this.db.sales.get(saleId) || null;
  }

  findAll(userId) {
    return Array.from(this.db.sales.values()).filter((sale) => !userId || sale.userId === userId);
  }

  findPendingWithoutAdvance(userId) {
    return this.findAll(userId).filter(
      (sale) => sale.status === SALE_STATUS.PENDING && sale.advancePaidAmount === 0
    );
  }

  findUserIdsWithPendingAdvanceSales() {
    return Array.from(
      new Set(this.findPendingWithoutAdvance().map((sale) => sale.userId))
    );
  }

  save(sale) {
    this.db.sales.set(sale.id, sale);
    return sale;
  }
}

module.exports = { SaleRepository };
