const { FirestoreHelper, COLLECTIONS } = require('./collections');

class PatientModel extends FirestoreHelper {
  constructor() {
    super(COLLECTIONS.PATIENTS);
  }

  // Find patient by email
  async findByEmail(email) {
    return this.findOne('email', email);
  }

  // Find patient by phone
  async findByPhone(phone) {
    return this.findOne('phone', phone);
  }
}

module.exports = new PatientModel();
