const { FirestoreHelper, COLLECTIONS } = require('./collections');

class AuditModel extends FirestoreHelper {
  constructor() {
    super(COLLECTIONS.AUDITS);
  }

  // Create audit log
  async logAction(action, userId, details) {
    return this.create({
      action,
      userId,
      details,
      timestamp: new Date().toISOString()
    });
  }

  // Find audits by user
  async findByUser(userId) {
    return this.find([{ field: 'userId', operator: '==', value: userId }]);
  }

  // Find audits by action
  async findByAction(action) {
    return this.find([{ field: 'action', operator: '==', value: action }]);
  }
}

module.exports = new AuditModel();
