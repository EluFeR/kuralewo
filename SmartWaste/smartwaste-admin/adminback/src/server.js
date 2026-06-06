require("dotenv").config();
const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const morgan = require("morgan");
const rateLimit = require("express-rate-limit");
const path = require("path");
const http = require("http");
const { Server } = require("socket.io");
const cron = require("node-cron");

const { initDB, getAll, insert, isReady } = require("./config/db");
const errorHandler = require("./middleware/errorHandler");

const citizenAuthRoutes = require("./routes/citizenAuthRoutes");
const authRoutes = require("./routes/authRoutes");
const requestsRoutes = require("./routes/requestsRoutes");
const notificationsRoutes = require("./routes/notificationsRoutes");
const paymentsRoutes = require("./routes/paymentsRoutes");
const chapaRoutes = require("./routes/chapaRoutes");
const aiRoutes = require("./routes/aiRoutes");
const dashboardRoutes = require("./routes/dashboardRoutes");
const citizenRoutes = require("./routes/citizenRoutes");
const collectorRoutes = require("./routes/collectorRoutes");
const analyticsRoutes = require("./routes/analyticsRoutes");

const app = express();
const server = http.createServer(app);

const io = new Server(server, {
  cors: { origin: "*", methods: ["GET", "POST"] },
});
app.set("io", io);

app.use(helmet({ crossOriginResourcePolicy: { policy: "cross-origin" } }));
app.use(cors({ origin: "*", methods: ["GET", "POST", "PUT", "DELETE"] }));
app.use(express.json());
app.use(morgan("dev"));
app.use("/uploads", express.static(path.join(__dirname, "../uploads")));

app.use(
  "/api",
  rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 300,
    message: {
      success: false,
      message: "Too many requests, please try again later.",
    },
  }),
);

app.use("/api/auth/admin", authRoutes);
app.use("/api/auth", citizenAuthRoutes);
app.use("/api/requests", requestsRoutes);
app.use("/api/notifications", notificationsRoutes);
app.use("/api/payments", paymentsRoutes);
app.use("/api/chapa", chapaRoutes);
app.use("/api/ai", aiRoutes);
app.use("/api/admin/dashboard", dashboardRoutes);
app.use("/api/admin/citizens", citizenRoutes);
app.use("/api/admin/collectors", collectorRoutes);
app.use("/api/admin/analytics", analyticsRoutes);

// ─── Debug (remove after fixing) ─────────────────────────────────────────────
app.get("/debug/tables", async (req, res) => {
  const { sequelize } = require("./config/db");
  const [results] = await sequelize.query(`
    SELECT table_name FROM information_schema.tables WHERE table_schema = 'public'
  `);
  res.json({ tables: results });
});

app.get("/debug/columns", async (req, res) => {
  const { sequelize } = require("./config/db");
  const [users] = await sequelize.query(`
    SELECT column_name, data_type FROM information_schema.columns
    WHERE table_name = 'Users' ORDER BY ordinal_position
  `);
  const [collectors] = await sequelize.query(`
    SELECT column_name, data_type FROM information_schema.columns
    WHERE table_name = 'Collectors' ORDER BY ordinal_position
  `);
  const [pickups] = await sequelize.query(`
    SELECT column_name, data_type FROM information_schema.columns
    WHERE table_name = 'PickupRequests' ORDER BY ordinal_position
  `);
  res.json({ users, collectors, pickups });
});

// ← ADDED
app.get("/debug/collectors-columns", async (req, res) => {
  const { sequelize } = require("./config/db");
  const [results] = await sequelize.query(`
    SELECT column_name, data_type 
    FROM information_schema.columns
    WHERE table_name = 'collectors'
    ORDER BY ordinal_position
  `);
  res.json(results);
});
app.get("/debug/analytics-error", async (req, res) => {
  const { PickupRequest } = require("./config/db");
  try {
    const rows = await PickupRequest.findAll({ limit: 1, raw: true });
    res.json({ success: true, sample: rows });
  } catch (e) {
    res.json({ success: false, error: e.message });
  }
});
app.get("/debug/dashboard", async (req, res) => {
  const { User, PickupRequest, Payment, Collector } = require("./config/db");
  try {
    const totalCitizens = await User.count({ where: { isVerified: true } });
    const totalCollectors = await Collector.count();
    const wasteResult = await PickupRequest.findAll({
      attributes: ["kg"],
      raw: true,
    });
    const revenueResult = await Payment.findAll({
      attributes: ["amount"],
      raw: true,
    });
    const totalCollections = await PickupRequest.count();
    res.json({
      success: true,
      totalCitizens,
      totalCollectors,
      wasteResult,
      revenueResult,
      totalCollections,
    });
  } catch (e) {
    res.json({ success: false, error: e.message });
  }
});
// ─── Health ───────────────────────────────────────────────────────────────────
app.get("/health", async (req, res) => {
  res.json({
    status: "ok",
    db: `neon-postgres (${isReady() ? "connected" : "offline"})`,
    timestamp: new Date().toISOString(),
  });
});

app.use((req, res) =>
  res
    .status(404)
    .json({ success: false, message: `Route ${req.originalUrl} not found.` }),
);
app.use(errorHandler);

io.on("connection", (socket) => {
  console.log("🔔 Client connected:", socket.id);
  socket.on("join-user", (userEmail) => {
    socket.join(userEmail);
    console.log(`👤 ${socket.id} joined room: ${userEmail}`);
  });
  socket.on("disconnect", () => {
    console.log("🔌 Client disconnected:", socket.id);
  });
});

cron.schedule(
  "0 9 * * 0",
  async () => {
    try {
      console.log("📅 Weekly pickup schedule check...");
      const pickups = await getAll("pickups");
      const pending = pickups.filter(
        (r) =>
          r.status === "pending" &&
          r.recurring === "weekly" &&
          new Date(r.createdAt) >
            new Date(Date.now() - 7 * 24 * 60 * 60 * 1000),
      );
      for (const request of pending) {
        const notification = await insert("notifications", {
          pickupId: request.id,
          userEmail: request.userEmail,
          kg: request.kg,
          price: request.kg * 3,
          status: "pending",
          type: "schedule_approval",
        });
        io.emit("schedule-notification", {
          id: notification.id,
          pickupId: request.id,
          message: `Weekly pickup request for tomorrow at 10:00 AM`,
          type: "schedule_approval",
        });
        io.to(request.userEmail).emit("schedule-notification", notification);
      }
    } catch (e) {
      console.error("Weekly scheduler error:", e);
    }
  },
  { timezone: "Africa/Addis_Ababa" },
);

cron.schedule(
  "0 9 * * 0",
  async () => {
    try {
      const users = await getAll("users");
      const citizens = users.filter((u) => u.role === "citizen");
      const now = new Date().toISOString();
      citizens.forEach((u) => {
        if (!u.email) return;
        io.to(u.email).emit("schedule-notification", {
          id: `weekly-${u.email}-${now}`,
          type: "schedule",
          title: "Weekly Pickup Reminder",
          message: "📌 Reminder: Your weekly pickup is tomorrow.",
          time: now,
          actionable: false,
          pickupId: null,
          kg: null,
          price: null,
        });
      });
      console.log("⏰ Sent weekly reminders to citizens");
    } catch (e) {
      console.error("Weekly reminder error:", e);
    }
  },
  { timezone: "Africa/Addis_Ababa" },
);

cron.schedule(
  "0 9 1 * *",
  async () => {
    try {
      const users = await getAll("users");
      const citizens = users.filter((u) => u.role === "citizen");
      const now = new Date().toISOString();
      citizens.forEach((u) => {
        if (!u.email) return;
        io.to(u.email).emit("schedule-notification", {
          id: `monthly-${u.email}-${now}`,
          type: "schedule",
          title: "Monthly Payment Reminder",
          message: "Your monthly waste pickup payment is due today. Thank you!",
          time: now,
          actionable: false,
          pickupId: null,
          kg: null,
          price: null,
        });
      });
      console.log("💳 Sent monthly payment reminders to citizens");
    } catch (e) {
      console.error("Monthly reminder error:", e);
    }
  },
  { timezone: "Africa/Addis_Ababa" },
);

const PORT = process.env.PORT || 5000;

const start = async () => {
  await initDB();
  server.listen(PORT, () => {
    console.log(`\n🚀 Backend running at http://localhost:${PORT}`);
    console.log(
      `🗄️  Database: Neon PostgreSQL (${isReady() ? "✅ connected" : "⚠️ offline"})`,
    );
    console.log(`🔌 Socket.IO ready`);
    console.log(`📅 Cron jobs scheduled\n`);
  });
};

start();

module.exports = { app, server, io };
