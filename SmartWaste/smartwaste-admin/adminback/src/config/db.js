const { Sequelize, DataTypes, Op } = require("sequelize");

// ── Sequelize connection to Neon PostgreSQL ───────────────────────────────────
const sequelize = new Sequelize(
  process.env.DB_NAME || "neondb",
  process.env.DB_USER || "neondb_owner",
  process.env.DB_PASSWORD,
  {
    host: process.env.DB_HOST,
    dialect: "postgres",
    port: parseInt(process.env.DB_PORT) || 5432,
    logging: false,
    pool: { max: 5, min: 0, acquire: 20000, idle: 10000 },
    dialectOptions: {
      ssl: { require: true, rejectUnauthorized: false },
      connectTimeout: 20000,
    },
  },
);

// ── Model definitions ─────────────────────────────────────────────────────────

const User = sequelize.define(
  "User",
  {
    id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
    name: { type: DataTypes.STRING },
    email: { type: DataTypes.STRING, unique: true },
    password: { type: DataTypes.STRING },
    otp: { type: DataTypes.STRING },
    otp_expires: { type: DataTypes.DATE }, // ← was BIGINT, actually timestamp
    isVerified: { type: DataTypes.BOOLEAN, defaultValue: false },
    role: { type: DataTypes.STRING, defaultValue: "citizen" },
    latitude: { type: DataTypes.DECIMAL },
    longitude: { type: DataTypes.DECIMAL },
    phone_number: { type: DataTypes.STRING }, // ← was "phone", now "phone_number"
  },
  { tableName: "Users", timestamps: true },
);

const PickupRequest = sequelize.define(
  "PickupRequest",
  {
    id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
    userEmail: { type: DataTypes.STRING },
    kg: { type: DataTypes.DOUBLE },
    wasteTypes: { type: DataTypes.JSONB },
    status: { type: DataTypes.STRING, defaultValue: "pending" },
    recurring: { type: DataTypes.STRING },
  },
  { tableName: "PickupRequests", timestamps: true, updatedAt: false },
);

const Notification = sequelize.define(
  "Notification",
  {
    id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
    pickupId: { type: DataTypes.INTEGER },
    userEmail: { type: DataTypes.STRING },
    kg: { type: DataTypes.DOUBLE },
    price: { type: DataTypes.DOUBLE },
    status: { type: DataTypes.STRING, defaultValue: "pending" },
    type: { type: DataTypes.STRING },
  },
  { tableName: "Notifications", timestamps: true }, // ← capital N
);

const Payment = sequelize.define(
  "Payment",
  {
    id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
    phone: { type: DataTypes.STRING },
    amount: { type: DataTypes.DOUBLE },
    userEmail: { type: DataTypes.STRING },
    transactionId: { type: DataTypes.STRING },
    status: { type: DataTypes.STRING, defaultValue: "completed" },
  },
  { tableName: "Payments", timestamps: true }, // ← capital P
);

const Admin = sequelize.define(
  "Admin",
  {
    id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
    name: { type: DataTypes.STRING },
    email: { type: DataTypes.STRING, unique: true },
    password: { type: DataTypes.STRING },
    role: { type: DataTypes.STRING, defaultValue: "admin" },
    lastLogin: { type: DataTypes.DATE },
  },
  { tableName: "admins", timestamps: true }, // ← stays lowercase
);

const Collector = sequelize.define(
  "Collector",
  {
    id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
    name: { type: DataTypes.STRING },
    email: { type: DataTypes.STRING, unique: true },
    phone_number: { type: DataTypes.STRING },
    password: { type: DataTypes.STRING },
    latitude: { type: DataTypes.DECIMAL },
    longitude: { type: DataTypes.DECIMAL },
    isAvailable: { type: DataTypes.BOOLEAN, defaultValue: false },
  },
  { tableName: "collectors", timestamps: true },
);
// ── DB initializer ────────────────────────────────────────────────────────────

let _ready = false;

const initDB = async () => {
  try {
    console.log("[DB] Connecting to Neon PostgreSQL...");
    await sequelize.authenticate();
    // ← remove the sync line entirely
    _ready = true;
    console.log("✅ Neon PostgreSQL connected");
  } catch (err) {
    console.warn("[DB] Connection failed:", err.message);
    _ready = false;
  }
};

const isReady = () => _ready;

// ── Model map ─────────────────────────────────────────────────────────────────

const MODEL_MAP = {
  users: User,
  pickups: PickupRequest,
  notifications: Notification,
  payments: Payment,
  admins: Admin,
  collectors: Collector,
};

// ── Cache ─────────────────────────────────────────────────────────────────────

const _cache = {};

const readDb = (name) => _cache[name] || [];

const refreshCache = async (name) => {
  const Model = MODEL_MAP[name];
  if (!Model || !_ready) return;
  try {
    const rows = await Model.findAll({ order: [["id", "ASC"]], raw: true });
    _cache[name] = rows;
  } catch (e) {
    console.warn(`[DB] refreshCache(${name}) failed:`, e.message);
  }
};

const refreshAll = async () => {
  await Promise.all(Object.keys(MODEL_MAP).map(refreshCache));
};

// ── Async CRUD helpers ────────────────────────────────────────────────────────

const getAll = async (name) => {
  const Model = MODEL_MAP[name];
  if (!Model || !_ready) return [];
  const rows = await Model.findAll({ order: [["id", "ASC"]], raw: true });
  _cache[name] = rows;
  return rows;
};

const getById = async (name, id) => {
  const Model = MODEL_MAP[name];
  if (!Model || !_ready) return null;
  const row = await Model.findByPk(id, { raw: true });
  return row || null;
};

const insert = async (name, record) => {
  const Model = MODEL_MAP[name];
  if (!Model || !_ready) throw new Error("DB not ready");
  const created = await Model.create(record);
  await refreshCache(name);
  return created.get({ plain: true });
};

const update = async (name, id, changes) => {
  const Model = MODEL_MAP[name];
  if (!Model || !_ready) return null;
  await Model.update(changes, { where: { id } });
  const updated = await Model.findByPk(id, { raw: true });
  await refreshCache(name);
  return updated;
};

const remove = async (name, id) => {
  const Model = MODEL_MAP[name];
  if (!Model || !_ready) return false;
  const count = await Model.destroy({ where: { id } });
  await refreshCache(name);
  return count > 0;
};

// ── Exports ───────────────────────────────────────────────────────────────────

module.exports = {
  sequelize,
  User,
  PickupRequest,
  Notification,
  Payment,
  Admin,
  Collector,
  initDB,
  isReady,
  readDb,
  refreshAll,
  refreshCache,
  getAll,
  getById,
  insert,
  update,
  remove,
  DATA_DIR: null,
};
