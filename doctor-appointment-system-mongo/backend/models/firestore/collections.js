const { getFirestore } = require('../../config/firebase');

// Collection names
const COLLECTIONS = {
  USERS: 'users',
  DOCTORS: 'doctors',
  PATIENTS: 'patients',
  APPOINTMENTS: 'appointments',
  AUDITS: 'audits'
};

// Get Firestore instance
const db = () => getFirestore();

// Generic CRUD operations
class FirestoreHelper {
  constructor(collectionName) {
    this.collectionName = collectionName;
  }

  // Create a new document
  async create(data) {
    const docRef = db().collection(this.collectionName).doc();
    const timestamp = new Date().toISOString();
    
    const docData = {
      ...data,
      id: docRef.id,
      createdAt: timestamp,
      updatedAt: timestamp
    };

    await docRef.set(docData);
    return { id: docRef.id, ...docData };
  }

  // Create with specific ID
  async createWithId(id, data) {
    const docRef = db().collection(this.collectionName).doc(id);
    const timestamp = new Date().toISOString();
    
    const docData = {
      ...data,
      id,
      createdAt: timestamp,
      updatedAt: timestamp
    };

    await docRef.set(docData);
    return { id, ...docData };
  }

  // Find by ID
  async findById(id) {
    const docRef = db().collection(this.collectionName).doc(id);
    const doc = await docRef.get();
    
    if (!doc.exists) {
      return null;
    }

    return { id: doc.id, ...doc.data() };
  }

  // Find one by field
  async findOne(field, value) {
    const snapshot = await db()
      .collection(this.collectionName)
      .where(field, '==', value)
      .limit(1)
      .get();

    if (snapshot.empty) {
      return null;
    }

    const doc = snapshot.docs[0];
    return { id: doc.id, ...doc.data() };
  }

  // Find all with query
  async find(queries = []) {
    let query = db().collection(this.collectionName);

    // Apply where clauses
    queries.forEach(({ field, operator, value }) => {
      query = query.where(field, operator, value);
    });

    const snapshot = await query.get();
    return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
  }

  // Find all documents
  async findAll() {
    const snapshot = await db().collection(this.collectionName).get();
    return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
  }

  // Update by ID
  async updateById(id, data) {
    const docRef = db().collection(this.collectionName).doc(id);
    const updateData = {
      ...data,
      updatedAt: new Date().toISOString()
    };

    await docRef.update(updateData);
    
    const doc = await docRef.get();
    return { id: doc.id, ...doc.data() };
  }

  // Delete by ID
  async deleteById(id) {
    const docRef = db().collection(this.collectionName).doc(id);
    await docRef.delete();
    return { id };
  }

  // Count documents
  async count(queries = []) {
    let query = db().collection(this.collectionName);

    queries.forEach(({ field, operator, value }) => {
      query = query.where(field, operator, value);
    });

    const snapshot = await query.get();
    return snapshot.size;
  }

  // Paginated query
  async paginate(queries = [], limit = 10, lastDoc = null) {
    let query = db().collection(this.collectionName);

    queries.forEach(({ field, operator, value }) => {
      query = query.where(field, operator, value);
    });

    query = query.limit(limit);

    if (lastDoc) {
      query = query.startAfter(lastDoc);
    }

    const snapshot = await query.get();
    const docs = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
    const lastVisible = snapshot.docs[snapshot.docs.length - 1];

    return { docs, lastVisible };
  }
}

// Export collection helpers
module.exports = {
  COLLECTIONS,
  FirestoreHelper,
  db
};
