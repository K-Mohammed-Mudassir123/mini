const { FirestoreHelper, COLLECTIONS, db } = require('./collections');

class AppointmentModel extends FirestoreHelper {
  constructor() {
    super(COLLECTIONS.APPOINTMENTS);
  }

  // Find appointments by doctor ID
  async findByDoctorId(doctorId) {
    return this.find([{ field: 'doctor_id', operator: '==', value: doctorId }]);
  }

  // Find appointments by patient ID
  async findByPatientId(patientId) {
    return this.find([{ field: 'patient_id', operator: '==', value: patientId }]);
  }

  // Find appointments by status
  async findByStatus(status) {
    return this.find([{ field: 'status', operator: '==', value: status }]);
  }

  // Find upcoming appointments for a doctor
  async findUpcomingByDoctor(doctorId) {
    const now = new Date().toISOString();
    
    // Fetch all appointments for this doctor
    const snapshot = await db()
      .collection(this.collectionName)
      .where('doctor_id', '==', doctorId)
      .get();

    // Filter in memory to avoid composite index
    const appointments = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
    
    return appointments
      .filter(apt => 
        apt.slotStart >= now && 
        (apt.status === 'pending' || apt.status === 'confirmed')
      )
      .sort((a, b) => a.slotStart.localeCompare(b.slotStart));
  }

  // Find appointments by doctor and date range
  async findByDoctorAndDateRange(doctorId, startDate, endDate) {    
    // Fetch all appointments for this doctor
    const snapshot = await db()
      .collection(this.collectionName)
      .where('doctor_id', '==', doctorId)
      .get();

    // Filter by date range in memory to avoid composite index requirement
    const appointments = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
    
    return appointments.filter(apt => {
      const slotStart = apt.slotStart;
      return slotStart >= startDate && slotStart <= endDate;
    });
  }

  // Check for conflicting appointments
  async hasConflict(doctorId, slotStart, excludeId = null) {
    // Fetch all appointments for this doctor
    const snapshot = await db()
      .collection(this.collectionName)
      .where('doctor_id', '==', doctorId)
      .get();

    // Filter in memory to avoid composite index
    const conflicts = snapshot.docs
      .map(doc => ({ id: doc.id, ...doc.data() }))
      .filter(apt => 
        apt.slotStart === slotStart && 
        (apt.status === 'pending' || apt.status === 'confirmed') &&
        apt.id !== excludeId
      );

    return conflicts.length > 0;
  }

  // Cancel appointment
  async cancelAppointment(id, cancelledBy, cancellationReason) {
    return this.updateById(id, {
      status: 'cancelled',
      cancelledBy,
      cancellationReason,
      cancellationDate: new Date().toISOString()
    });
  }
}

module.exports = new AppointmentModel();
