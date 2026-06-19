// ==========================================
// In-Memory Database with JSON Persistence
// Replaces MongoDB/Mongoose for zero-dependency setup
// ==========================================

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const DB_FILE = path.join(__dirname, 'data', 'db.json');

// Default data structure
const defaultData = {
  users: [],
  products: [],
  orders: []
};

// Ensure data directory exists
function ensureDataDir() {
  const dir = path.dirname(DB_FILE);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
}

// Load database from file
function loadDB() {
  ensureDataDir();
  try {
    if (fs.existsSync(DB_FILE)) {
      const raw = fs.readFileSync(DB_FILE, 'utf-8');
      return JSON.parse(raw);
    }
  } catch (e) {
    console.error('DB load error:', e.message);
  }
  return JSON.parse(JSON.stringify(defaultData));
}

// Save database to file
function saveDB(data) {
  ensureDataDir();
  fs.writeFileSync(DB_FILE, JSON.stringify(data, null, 2));
}

// Generate unique ID (mimics MongoDB ObjectId format)
function generateId() {
  return crypto.randomBytes(12).toString('hex');
}

// Get database
let db = loadDB();

// ==========================================
// Collection class (mimics Mongoose Model)
// ==========================================
class Collection {
  constructor(name) {
    this.name = name;
  }

  _getAll() {
    db = loadDB();
    return db[this.name] || [];
  }

  _save(items) {
    db[this.name] = items;
    saveDB(db);
  }

  // Find all with optional query
  find(query = {}) {
    let items = this._getAll();
    items = this._applyQuery(items, query);
    
    // Return chainable object
    return new QueryBuilder(items);
  }

  // Find one
  findOne(query = {}) {
    const items = this._getAll();
    return this._applyQuery(items, query)[0] || null;
  }

  // Find by ID
  findById(id) {
    const items = this._getAll();
    return items.find(item => item._id === id) || null;
  }

  // Count documents
  countDocuments(query = {}) {
    let items = this._getAll();
    items = this._applyQuery(items, query);
    return items.length;
  }

  // Create
  create(data) {
    const items = this._getAll();
    const newItem = {
      _id: generateId(),
      ...data,
      createdAt: data.createdAt || new Date().toISOString()
    };
    items.push(newItem);
    this._save(items);
    return newItem;
  }

  // Insert many
  insertMany(dataArray) {
    const items = this._getAll();
    const newItems = dataArray.map(data => ({
      _id: generateId(),
      ...data,
      createdAt: data.createdAt || new Date().toISOString()
    }));
    items.push(...newItems);
    this._save(items);
    return newItems;
  }

  // Find by ID and update
  findByIdAndUpdate(id, updateData, options = {}) {
    const items = this._getAll();
    const index = items.findIndex(item => item._id === id);
    if (index === -1) return null;
    
    // Remove internal fields from update
    const { _id, ...cleanUpdate } = updateData;
    items[index] = { ...items[index], ...cleanUpdate };
    this._save(items);
    return items[index];
  }

  // Find by ID and delete
  findByIdAndDelete(id) {
    const items = this._getAll();
    const index = items.findIndex(item => item._id === id);
    if (index === -1) return null;
    const deleted = items.splice(index, 1)[0];
    this._save(items);
    return deleted;
  }

  // Delete many
  deleteMany(query = {}) {
    if (Object.keys(query).length === 0) {
      this._save([]);
      return { deletedCount: this._getAll().length };
    }
    const items = this._getAll();
    const toKeep = items.filter(item => !this._matchesQuery(item, query));
    this._save(toKeep);
    return { deletedCount: items.length - toKeep.length };
  }

  // Simple aggregation support
  aggregate(pipeline) {
    let items = this._getAll();
    
    for (const stage of pipeline) {
      if (stage.$match) {
        items = this._applyQuery(items, stage.$match);
      }
      if (stage.$group) {
        items = this._applyGroup(items, stage.$group);
      }
    }
    
    return items;
  }

  // Apply query filter
  _applyQuery(items, query) {
    if (!query || Object.keys(query).length === 0) return [...items];

    return items.filter(item => this._matchesQuery(item, query));
  }

  _matchesQuery(item, query) {
    for (const [key, value] of Object.entries(query)) {
      // Handle $or
      if (key === '$or') {
        const orResult = value.some(subQuery => this._matchesQuery(item, subQuery));
        if (!orResult) return false;
        continue;
      }

      // Handle $ne
      if (typeof value === 'object' && value !== null && '$ne' in value) {
        if (item[key] === value.$ne) return false;
        continue;
      }

      // Handle $regex
      if (typeof value === 'object' && value !== null && '$regex' in value) {
        const flags = value.$options || '';
        const regex = new RegExp(value.$regex, flags);
        if (!regex.test(item[key] || '')) return false;
        continue;
      }

      // Handle $in
      if (typeof value === 'object' && value !== null && '$in' in value) {
        if (!value.$in.includes(item[key])) return false;
        continue;
      }

      // Direct comparison
      if (item[key] !== value) return false;
    }
    return true;
  }

  // Simple $group support
  _applyGroup(items, groupSpec) {
    const groups = {};
    
    for (const item of items) {
      const groupKey = groupSpec._id ? String(item[groupSpec._id.replace('$', '')]) : 'null';
      if (!groups[groupKey]) {
        groups[groupKey] = { _id: groupSpec._id ? item[groupSpec._id.replace('$', '')] : null };
      }
      
      for (const [field, op] of Object.entries(groupSpec)) {
        if (field === '_id') continue;
        if (op.$sum) {
          if (typeof op.$sum === 'number') {
            groups[groupKey][field] = (groups[groupKey][field] || 0) + op.$sum;
          } else {
            const sumField = op.$sum.replace('$', '');
            groups[groupKey][field] = (groups[groupKey][field] || 0) + (item[sumField] || 0);
          }
        }
        if (op.$count) {
          groups[groupKey][field] = (groups[groupKey][field] || 0) + 1;
        }
      }
    }
    
    return Object.values(groups);
  }
}

// QueryBuilder for chaining .sort().skip().limit().populate()
class QueryBuilder {
  constructor(items) {
    this.items = [...items];
    this._populateFields = [];
  }

  sort(sortObj) {
    if (!sortObj) return this;
    const [field, order] = Object.entries(sortObj)[0];
    this.items.sort((a, b) => {
      if (a[field] < b[field]) return -1 * order;
      if (a[field] > b[field]) return 1 * order;
      return 0;
    });
    return this;
  }

  skip(n) {
    this.items = this.items.slice(n);
    return this;
  }

  limit(n) {
    this.items = this.items.slice(0, n);
    return this;
  }

  populate(field, selectFields) {
    this._populateFields.push({ field, selectFields });
    return this;
  }

  // Execute (return items) - makes it thenable
  then(resolve, reject) {
    try {
      // Apply population
      if (this._populateFields.length > 0) {
        for (const pop of this._populateFields) {
          this.items = this.items.map(item => {
            if (item[pop.field]) {
              const refCollection = pop.field === 'user' ? 'users' : pop.field + 's';
              const refDb = loadDB();
              const refItem = (refDb[refCollection] || []).find(r => r._id === item[pop.field]);
              if (refItem && pop.selectFields) {
                const fields = pop.selectFields.split(' ');
                const selected = { _id: refItem._id };
                fields.forEach(f => { if (refItem[f] !== undefined) selected[f] = refItem[f]; });
                item[pop.field] = selected;
              } else if (refItem) {
                item[pop.field] = refItem;
              }
            }
            return item;
          });
        }
      }
      resolve(this.items);
    } catch (e) {
      reject(e);
    }
  }
}

// Create collections
const Users = new Collection('users');
const Products = new Collection('products');
const Orders = new Collection('orders');

module.exports = { Users, Products, Orders, generateId, loadDB, saveDB };
