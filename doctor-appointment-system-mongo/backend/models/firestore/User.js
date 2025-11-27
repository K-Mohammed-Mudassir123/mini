const bcrypt = require('bcryptjs');
const { FirestoreHelper, COLLECTIONS } = require('./collections');

class UserModel extends FirestoreHelper {
  constructor() {
    super(COLLECTIONS.USERS);
  }

  // Hash password before creating user
  async create(data) {
    if (data.password) {
      const salt = await bcrypt.genSalt(10);
      data.password = await bcrypt.hash(data.password, salt);
    }
    return super.create(data);
  }

  // Find user by email
  async findByEmail(email) {
    return this.findOne('email', email);
  }

  // Compare password
  async comparePassword(plainPassword, hashedPassword) {
    return bcrypt.compare(plainPassword, hashedPassword);
  }

  // Update with password hashing
  async updateById(id, data) {
    if (data.password) {
      const salt = await bcrypt.genSalt(10);
      data.password = await bcrypt.hash(data.password, salt);
    }
    return super.updateById(id, data);
  }
}

module.exports = new UserModel();
