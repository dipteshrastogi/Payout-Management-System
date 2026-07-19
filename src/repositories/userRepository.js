class UserRepository {
  constructor(db) {
    this.db = db;
  }

  findById(userId) {
    return this.db.users.get(userId) || null;
  }

  exists(userId) {
    return this.db.users.has(userId);
  }

  save(user) {
    this.db.users.set(user.id, user);
    return user;
  }
}

module.exports = { UserRepository };
