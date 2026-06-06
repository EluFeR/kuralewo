import User from "../models/User.js";
import PickupRequest from "../models/PickupRequest.js";
import Notification from "../models/Notification.js";
import Payment from "../models/Payment.js";
import sequelize from "../config/database.js";

let _dbReady = false;
let _dbReadyPromise = null;
let _lastAttempt = 0;
const RETRY_INTERVAL_MS = 30_000;

export const isPostgresAvailable = () => _dbReady;

const ensureDb = async () => {
  if (_dbReady) return;
  if (_dbReadyPromise) return _dbReadyPromise;

  const now = Date.now();
  if (now - _lastAttempt < RETRY_INTERVAL_MS) return;
  _lastAttempt = now;

  _dbReadyPromise = (async () => {
    try {
      console.log("[DB] Authenticating...");
      await sequelize.authenticate();
      console.log("[DB] Auth success, syncing schema...");
      await sequelize.sync({ alter: true });
      _dbReady = true;
      console.log("[DB] PostgreSQL connected ✓");
    } catch (err) {
      _dbReady = false;
      _lastAttempt = 0;
      if (err.code === "ENOTFOUND" || err.code === "ECONNREFUSED") {
        console.warn("[DB] No internet connection — running in offline mode");
      } else {
        console.warn("[DB] PostgreSQL unavailable:", err.message);
      }
    } finally {
      _dbReadyPromise = null;
    }
  })();

  return _dbReadyPromise;
};

export const initPostgres = ensureDb;

const withDb = async (fn, fallback) => {
  await ensureDb();
  if (!_dbReady) {
    if (fallback !== undefined) return fallback;
    throw new Error("Database is offline. Please try again later.");
  }
  try {
    return await fn();
  } catch (err) {
    if (
      err.name === "SequelizeConnectionError" ||
      err.name === "SequelizeConnectionRefusedError" ||
      err.code === "ENOTFOUND" ||
      err.code === "ECONNREFUSED"
    ) {
      _dbReady = false;
      _lastAttempt = 0;
      console.warn("[DB] Lost connection to PostgreSQL — switching to offline mode");
      if (fallback !== undefined) return fallback;
    }
    throw err;
  }
};

// ── Users ─────────────────────────────────────────────────────────────────────

export const loadUsersDB = async () => {
  return withDb(
    async () => {
      const users = await User.findAll({ order: [["id", "ASC"]] });
      return { users: users.map((u) => u.get({ plain: true })), nextId: 1 };
    },
    { users: [], nextId: 1 }
  );
};

export const findUserByEmail = async (email) => {
  return withDb(() => User.findOne({ where: { email } }), null);
};

export const upsertUser = async (userData) => {
  return withDb(async () => {
    const [user] = await User.upsert({ ...userData });
    return user;
  });
};

export const updateUser = async (email, updates) => {
  return withDb(async () => {
    await User.update({ ...updates }, { where: { email } });
    return User.findOne({ where: { email } });
  });
};

// ── Pickup Requests ───────────────────────────────────────────────────────────

export const getRequests = async () => {
  return withDb(
    () => PickupRequest.findAll({ order: [["createdAt", "DESC"]] }),
    []
  );
};

export const createRequest = async (requestData) => {
  return withDb(() =>
    PickupRequest.create({
      userEmail: requestData.userEmail,
      kg: requestData.kg,
      wasteTypes: requestData.wasteTypes ?? null,
      status: "pending",
      recurring: requestData.recurring ?? null,
    })
  );
};

// ── Notifications ─────────────────────────────────────────────────────────────

export const createNotification = async (notifData) => {
  return withDb(() =>
    Notification.create({
      pickupId: notifData.pickupId ?? null,
      userEmail: notifData.userEmail,
      kg: notifData.kg ?? null,
      price: notifData.price ?? null,
      status: "pending",
      type: notifData.type ?? null,
    })
  );
};

export const updateNotificationStatus = async (id, status) => {
  return withDb(async () => {
    await Notification.update({ status, updatedAt: new Date() }, { where: { id } });
    return Notification.findOne({ where: { id } });
  });
};

export const getUserNotifications = async (userEmail) => {
  return withDb(
    () => Notification.findAll({ where: { userEmail }, order: [["createdAt", "DESC"]] }),
    []
  );
};

// ── Payments ──────────────────────────────────────────────────────────────────

export const createPayment = async (paymentData) => {
  return withDb(() =>
    Payment.create({
      phone: paymentData.phone,
      amount: paymentData.amount,
      userEmail: paymentData.userEmail || "",
      transactionId: paymentData.transactionId,
      status: "completed",
    })
  );
};

export const getPayments = async () => {
  return withDb(
    () => Payment.findAll({ order: [["createdAt", "DESC"]] }),
    []
  );
};

export const getUserPayments = async (userEmail) => {
  return withDb(
    () => Payment.findAll({ where: { userEmail }, order: [["createdAt", "DESC"]] }),
    []
  );
};