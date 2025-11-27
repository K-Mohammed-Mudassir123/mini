const { FirestoreHelper, COLLECTIONS } = require('./collections');

class DoctorModel extends FirestoreHelper {
  constructor() {
    super(COLLECTIONS.DOCTORS);
  }

  // Find doctor by email
  async findByEmail(email) {
    return this.findOne('email', email);
  }

  // Find doctor by license number
  async findByLicenseNumber(licenseNumber) {
    return this.findOne('license_number', licenseNumber);
  }

  // Find verified doctors
  async findVerified() {
    return this.find([{ field: 'verification_status', operator: '==', value: 'verified' }]);
  }

  // Find pending verification doctors
  async findPendingVerification() {
    return this.find([
      { field: 'verification_status', operator: 'in', value: ['pending', 'manual_review'] }
    ]);
  }

  // Update verification status
  async updateVerificationStatus(id, status, verifiedBy = null) {
    const updateData = {
      verification_status: status,
      updated_at: new Date().toISOString()
    };

    if (verifiedBy) {
      updateData.verified_by = verifiedBy;
      updateData.verified_at = new Date().toISOString();
    }

    return this.updateById(id, updateData);
  }
}

module.exports = new DoctorModel();
