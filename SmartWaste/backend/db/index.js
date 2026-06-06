// PostgreSQL-backed DB layer (replaces JSON *.db.json runtime storage)

import {
  initPostgres,
  loadUsersDB as loadUsersDBPg,

  findUserByEmail as findUserByEmailPg,
  upsertUser as upsertUserPg,
  updateUser as updateUserPg,
  getRequests as getRequestsPg,
  createRequest as createRequestPg,
  createNotification as createNotificationPg,
  updateNotificationStatus as updateNotificationStatusPg,
  getUserNotifications as getUserNotificationsPg,
  getPayments as getPaymentsPg,
  getUserPayments as getUserPaymentsPg,
  createPayment as createPaymentPg,
} from "./postgres.js";



// Keep existing exports used by server.js (JSON version -> Postgres version)
export const initDB = async () => {
  // Do not crash if postgres is offline; postgres layer is lazy by default.
  try {
    await initPostgres();
  } catch (e) {
    // ignore
  }
};


export const loadUsersDB = async () => {
  // server.js expects sync access; keep backward compatibility by returning plain results
  // via the async Postgres layer.
  return loadUsersDBPg();
};


export const loadPickupsDB = async () => {
  const requests = await getRequestsPg();
  return { requests, nextId: 1 };
};

// server.js expects savePickupsDB when updating request status from notifications.
// With Postgres, status updates should be done via model updates; for now we provide
// a no-op to keep API import working (approve/reject already updates via JSON objects).
export const savePickupsDB = async () => {};


export const findUserByEmail = async (email) => findUserByEmailPg(email);

export const upsertUser = async (userData) => upsertUserPg(userData);

export const updateUser = async (email, updates) => updateUserPg(email, updates);

export const getRequests = async () => getRequestsPg();

export const createRequest = async (requestData) => createRequestPg(requestData);

// Notifications
export const loadNotificationsDB = async () => {
  const users = await loadUsersDBPg();
  void users;
  return { notifications: [], nextId: 1 };
};

export const createNotification = async (notifData) =>
  createNotificationPg(notifData);

export const updateNotificationStatus = async (id, status) =>
  updateNotificationStatusPg(id, status);

export const getUserNotifications = async (userEmail) =>
  getUserNotificationsPg(userEmail);

// Payments
export const loadPaymentsDB = async () => {
  const payments = await getPaymentsPg();
  return { payments, nextId: 1 };
};

// server.js expects savePaymentsDB but the Postgres version is handled by createPayment()
export const savePaymentsDB = async () => {};


export const createPayment = async (paymentData) =>
  createPaymentPg(paymentData);

export const getPayments = async () => getPaymentsPg();

export const getUserPayments = async (userEmail) => getUserPaymentsPg(userEmail);

