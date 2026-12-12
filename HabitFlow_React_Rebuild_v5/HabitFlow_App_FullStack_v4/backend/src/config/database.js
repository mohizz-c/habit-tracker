const mongoose = require('mongoose');

/**
 * Singleton pattern: exactly one Database object (and one Mongoose
 * connection) exists for the whole application.
 */
class Database {
  constructor() {
    if (Database._instance) return Database._instance;
    this.connection = null;
    Database._instance = this;
  }
  static getInstance() { return new Database(); }
  async connect(uri) {
    if (!uri) throw new Error('MONGODB_URI is required in backend/.env');
    if (this.connection && mongoose.connection.readyState === 1) return this.connection;
    await mongoose.connect(uri);
    this.connection = mongoose.connection;
    return this.connection;
  }
  async disconnect() {
    await mongoose.disconnect();
    this.connection = null;
  }
}
module.exports = Database;
