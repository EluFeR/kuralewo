import express from "express";
import cors from "cors";
import bcrypt from "bcryptjs";
import crypto from "crypto";
import dotenv from "dotenv";
import multer from "multer";
import path from "path";
import fs from "fs";
import { readFileSync } from "fs";
import { createRequire } from "module";
import {
  initDB,
  loadUsersDB,
  loadPickupsDB,
  savePickupsDB,
  findUserByEmail,
  upsertUser,
  updateUser,
  getRequests,
  createRequest,
  loadNotificationsDB,
  createNotification,
  updateNotificationStatus,
  getUserNotifications,
  loadPaymentsDB,
  savePaymentsDB,
  createPayment,
  getPayments,
  getUserPayments,
} from "./db/index.js";
import chapaRouter from "./routes/chapaRouter.js";
import { Server } from "socket.io";
import cron from "node-cron";

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;

// ==================== MIDDLEWARE ====================
app.use(cors({ origin: "http://localhost:5173", credentials: true }));
app.use(express.json());
app.use("/uploads", express.static("uploads"));

// ==================== MULTER ====================
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const dir = "uploads/avatars";
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
    cb(null, dir);
  },
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname);
    cb(null, `avatar-${Date.now()}${ext}`);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 2 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    const allowed = ["image/jpeg", "image/png", "image/webp"];
    allowed.includes(file.mimetype)
      ? cb(null, true)
      : cb(new Error("Images only (jpeg, png, webp)"));
  },
});

// ==================== STARTUP ====================
const startServer = async () => {
  // Try to connect to DB — server still boots if DB is offline
  try {
    await initDB();
    console.log("✅ Database connected");
  } catch (e) {
    console.warn("⚠️  Database offline — running in offline mode:", e.message);
  }

  const server = app.listen(PORT, () => {
    console.log(`✅ Backend: http://localhost:${PORT}`);
    console.log("📁 Users DB: postgres (Neon)");
    console.log("📁 Pickup DB: postgres (Neon)");
    console.log("✅ Ready - Pickup requests saved separately");
  });

  const io = new Server(server, {
    cors: { origin: "http://localhost:5173", methods: ["GET", "POST"] },
  });

  // ==================== SOCKET.IO ====================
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

  // ==================== CRON: Weekly pickup scheduler ====================
  cron.schedule(
    "0 9 * * 0",
    async () => {
      try {
        console.log("📅 Weekly pickup schedule check...");
        const pickupsDb = await loadPickupsDB();
        const requests = pickupsDb?.requests ?? [];

        const pendingPickups = requests.filter(
          (r) =>
            (!r.status || r.status === "pending") &&
            r.recurring === "weekly" &&
            new Date(r.createdAt) >
              new Date(Date.now() - 7 * 24 * 60 * 60 * 1000),
        );

        await Promise.all(
          pendingPickups.map(async (request) => {
            const notification = await createNotification({
              pickupId: request.id,
              userEmail: request.userEmail,
              kg: request.kg,
              price: request.kg * 3,
              type: "schedule_approval",
            });

            io.emit("schedule-notification", {
              id: notification.id,
              pickupId: request.id,
              message: `Pickup Schedule Approval\nWeekly pickup request for tomorrow at 10:00 AM`,
              type: "schedule_approval",
            });
            io.to(request.userEmail).emit(
              "schedule-notification",
              notification,
            );
            console.log(
              `📅 Weekly schedule notif #${notification.id} for ${request.userEmail}`,
            );
          }),
        );
      } catch (e) {
        console.error("Weekly scheduler error:", e);
      }
    },
    { scheduled: true, timezone: "Africa/Addis_Ababa" },
  );

  // ==================== CRON: Weekly reminder ====================
  cron.schedule("0 9 * * 0", async () => {
    try {
      const { users } = await loadUsersDB();
      const now = new Date();
      users.forEach((u) => {
        if (!u.email) return;
        io.to(u.email).emit("schedule-notification", {
          id: `weekly-${u.email}-${now.toISOString()}`,
          type: "schedule",
          title: "Weekly Pickup Reminder",
          message: "📌 Reminder: Your weekly pickup is tomorrow.",
          time: now.toISOString(),
          actionable: false,
          pickupId: null,
          kg: null,
          price: null,
        });
      });
      console.log("⏰ Sent weekly schedule-notification to users");
    } catch (e) {
      console.error("Weekly scheduler error:", e);
    }
  });

  // ==================== CRON: Monthly payment reminder ====================
  cron.schedule("0 9 1 * *", async () => {
    try {
      const { users } = await loadUsersDB();
      const now = new Date();
      users.forEach((u) => {
        if (!u.email) return;
        io.to(u.email).emit("schedule-notification", {
          id: `monthly-${u.email}-${now.toISOString()}`,
          type: "schedule",
          title: "Monthly Payment Reminder",
          message:
            "Your monthly waste pickup payment is due today. Thank you for your cooperation.",
          time: now.toISOString(),
          actionable: false,
          pickupId: null,
          kg: null,
          price: null,
        });
      });
      console.log("💳 Sent monthly schedule-notification to users");
    } catch (e) {
      console.error("Monthly scheduler error:", e);
    }
  });

  // ==================== DASHBOARD ====================
  app.get("/", async (req, res) => {
    try {
      const usersDb = await loadUsersDB();
      const pickupsDb = await loadPickupsDB();
      const paymentsDb = await loadPaymentsDB();

      res.json({
        message: "Smart Waste Backend - Pickup DB Separated ✅",
        users: usersDb.users,
        pickups: pickupsDb.requests || [],
        payments: paymentsDb.payments || [],
        stats: {
          users: usersDb.users.length,
          pickups: (pickupsDb.requests || []).length,
          payments: (paymentsDb.payments || []).length,
        },
      });
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  });

  // ==================== AUTH ====================

  // Send OTP
  app.post("/api/auth/send-otp", async (req, res) => {
    try {
      const { name, email, phone, latitude, longitude } = req.body;
      if (!name || !email)
        return res.status(400).json({ error: "Name & email required" });
      if (latitude == null || longitude == null)
        return res
          .status(400)
          .json({ error: "Location (latitude & longitude) is required" });

      const existingUser = await findUserByEmail(email);
      const existing = existingUser?.isVerified;
      if (existing) return res.status(400).json({ error: "User exists" });

      const otp = crypto.randomInt(100000, 999999).toString();
      const otpExpires = Date.now() + 10 * 60 * 1000;

      await upsertUser({
        name,
        email,
        isVerified: false,
        otp,
        otp_expires: otpExpires,
        phone: phone || null,
        latitude,
        longitude,
      });

      console.log(`🔥 OTP ${otp} → ${email} | 📍 (${latitude}, ${longitude})`);
      res.json({ success: true });
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  });

  // Verify OTP
  app.post("/api/auth/verify-otp", async (req, res) => {
    try {
      const { email, otp, password } = req.body;
      const { users: dbUsers } = await loadUsersDB();

      const user = dbUsers.find(
        (u) =>
          u.email === email &&
          u.otp === otp &&
          u.otp_expires > Date.now() &&
          !u.isVerified,
      );
      if (!user) return res.status(400).json({ error: "Invalid OTP" });

      const hashedPassword = await bcrypt.hash(password, 12);
      await updateUser(email, {
        password: hashedPassword,
        otp: null,
        otp_expires: null,
        isVerified: true,
        role: "citizen",
      });

      console.log(
        `✅ Signup ${user.name} | 📍 (${user.latitude}, ${user.longitude})`,
      );
      res.json({ success: true });
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  });

  // Login
  app.post("/api/auth/login", async (req, res) => {
    try {
      const { email, password } = req.body;
      const { users: dbUsers } = await loadUsersDB();
      const user = dbUsers.find((u) => u.email === email && u.isVerified);
      if (!user) return res.status(400).json({ error: "User not verified" });

      const valid = await bcrypt.compare(password, user.password);
      if (!valid) return res.status(400).json({ error: "Wrong password" });

      console.log(`✅ Login ${user.name}`);
      res.json({
        success: true,
        user: {
          id: user.id,
          name: user.name,
          email: user.email,
          role: user.role,
          avatar: user.avatar || null,
          phone: user.phone || null,
          latitude: user.latitude ?? null,
          longitude: user.longitude ?? null,
        },
      });
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  });

  // Update Profile
  app.put("/api/auth/update-profile", async (req, res) => {
    try {
      const { email, name, newEmail, phone, latitude, longitude } = req.body;
      if (!email) return res.status(400).json({ error: "Email required" });

      const user = await findUserByEmail(email);
      if (!user) return res.status(404).json({ error: "User not found" });

      if (newEmail && newEmail !== email) {
        const existing = await findUserByEmail(newEmail);
        if (existing)
          return res.status(400).json({ error: "Email already in use" });
      }

      await updateUser(email, {
        name: name || user.name,
        email: newEmail || email,
        phone: phone || user.phone,
        latitude: latitude ?? user.latitude,
        longitude: longitude ?? user.longitude,
      });

      const updatedUser = await findUserByEmail(newEmail || email);
      console.log(`✅ Profile updated for ${email}`);
      res.json({
        success: true,
        user: {
          id: updatedUser.id,
          name: updatedUser.name,
          email: updatedUser.email,
          role: updatedUser.role,
          avatar: updatedUser.avatar || null,
          phone: updatedUser.phone || null,
          latitude: updatedUser.latitude ?? null,
          longitude: updatedUser.longitude ?? null,
        },
      });
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  });

  // Upload Avatar
  app.post(
    "/api/auth/upload-avatar",
    upload.single("avatar"),
    async (req, res) => {
      try {
        const { email } = req.body;
        if (!email) return res.status(400).json({ error: "Email required" });

        const user = await findUserByEmail(email);
        if (!user) return res.status(404).json({ error: "User not found" });

        const avatarUrl = `http://localhost:5000/uploads/avatars/${req.file.filename}`;

        if (user.avatar) {
          const oldPath = user.avatar.replace("http://localhost:5000/", "");
          if (fs.existsSync(oldPath)) fs.unlinkSync(oldPath);
        }

        await updateUser(email, { avatar: avatarUrl });
        console.log(`🖼️ Avatar updated for ${email}`);
        res.json({ success: true, avatarUrl });
      } catch (error) {
        res.status(500).json({ error: error.message });
      }
    },
  );

  // ==================== WASTE REQUESTS ====================

  app.post("/api/requests", async (req, res) => {
    try {
      const { kg, userEmail, wasteTypes } = req.body;
      if (!kg) return res.status(400).json({ error: "kg required" });

      const price = kg * 3;
      const request = await createRequest({
        kg,
        userEmail,
        wasteTypes: wasteTypes || null,
      });

      const notification = await createNotification({
        pickupId: request.id,
        userEmail,
        kg,
        price,
      });

      io.emit("price-notification", {
        id: notification.id,
        pickupId: request.id,
        kg,
        price,
        message: `Pickup approved for ${kg}kg. Price: ${price} ETB`,
      });

      if (wasteTypes) {
        if (wasteTypes.recyclable?.length > 0) {
          wasteTypes.recyclable.forEach((m) => {
            console.log(`   ♻️  ${m.type}: ${m.weight} kg`);
          });
        }
        if (wasteTypes.nonRecyclable) {
          console.log(
            `   🗑️  Non-Recyclable: ${wasteTypes.nonRecyclable.weight} kg`,
          );
        }
      }

      console.log(
        `🗑️ Request #${request.id} → ${kg}kg → Price: ${price} ETB → Notif #${notification.id}`,
      );
      res.json({ success: true, request, notification });
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  });

  app.get("/api/requests", async (req, res) => {
    try {
      const { userEmail } = req.query;
      const allRequests = await getRequests();
      const userRequests = userEmail
        ? allRequests.filter((r) => r.userEmail === userEmail)
        : allRequests;
      res.json({ success: true, requests: userRequests });
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  });

  // ==================== NOTIFICATIONS ====================

  app.get("/api/notifications", async (req, res) => {
    try {
      const { userEmail } = req.query;
      if (!userEmail)
        return res.status(400).json({ error: "userEmail required" });
      const notifications = await getUserNotifications(userEmail);
      res.json({ success: true, notifications });
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  });

  app.put("/api/notifications/:id/approve", async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      if (isNaN(id)) return res.status(400).json({ error: "Invalid id" });

      const notification = await updateNotificationStatus(id, "approved");
      if (!notification)
        return res.status(404).json({ error: "Notification not found" });

      const pickupsDb = await loadPickupsDB();
      const request = pickupsDb.requests.find(
        (r) => r.id === notification.pickupId,
      );
      if (request) {
        request.status = "approved";
        await savePickupsDB(pickupsDb);
      }

      io.to(notification.userEmail).emit("notification-update", notification);
      io.emit("notification-update", notification);
      res.json({ success: true, notification });
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  });

  app.put("/api/notifications/:id/reject", async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      if (isNaN(id)) return res.status(400).json({ error: "Invalid id" });

      const notification = await updateNotificationStatus(id, "rejected");
      if (!notification)
        return res.status(404).json({ error: "Notification not found" });

      const pickupsDb = await loadPickupsDB();
      const request = pickupsDb.requests.find(
        (r) => r.id === notification.pickupId,
      );
      if (request) {
        request.status = "rejected";
        await savePickupsDB(pickupsDb);
      }

      io.to(notification.userEmail).emit("notification-update", notification);
      io.emit("notification-update", notification);
      res.json({ success: true, notification });
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  });

  // ==================== PAYMENTS ====================

  app.use("/api/chapa", chapaRouter);

  app.post("/api/payments", async (req, res) => {
    try {
      const { phone, amount, userEmail } = req.body;
      if (!phone || !amount)
        return res.status(400).json({ error: "Phone and amount required" });

      const transactionId = `TXN${Date.now()}${Math.random().toString(36).substr(2, 4)}`;
      const payment = await createPayment({
        phone,
        amount: parseFloat(amount),
        userEmail: userEmail || "",
        transactionId,
      });

      console.log(
        `💳 Payment #${payment.id} - ${amount} ETB via Telebirr (${phone})`,
      );

      io.emit("payment-notification", {
        id: payment.id,
        amount,
        transactionId,
        message: `Payment of ${amount} ETB successful`,
      });

      res.json({ success: true, payment });
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  });

  app.get("/api/payments", async (req, res) => {
    try {
      const { userEmail } = req.query;
      const allPayments = await getPayments();
      const userPayments = userEmail
        ? allPayments.filter((p) => p.userEmail === userEmail)
        : allPayments;
      res.json({ success: true, payments: userPayments });
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  });

  app.get("/api/payments/stats", async (req, res) => {
    try {
      const { userEmail } = req.query;
      const payments = userEmail
        ? await getUserPayments(userEmail)
        : await getPayments();
      const totalPaid = payments
        .filter((p) => p.status === "completed")
        .reduce((sum, p) => sum + p.amount, 0);

      res.json({
        success: true,
        stats: {
          totalPaid,
          totalTransactions: payments.length,
          completedTransactions: payments.filter(
            (p) => p.status === "completed",
          ).length,
        },
      });
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  });

  // ==================== AI CHAT ====================

  const _require = createRequire(import.meta.url);

  const systemInstruction = readFileSync(
    new URL("./config/systemInstruction.txt", import.meta.url),
    "utf8",
  );

  app.post("/api/ai/chat", async (req, res) => {
    try {
      const { message, history } = req.body;
      if (!message?.trim()) {
        return res.status(400).json({ error: "message is required" });
      }

      const { GoogleGenAI } = await import("@google/genai");
      const genAI = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

      const contents = [];
      if (Array.isArray(history)) {
        for (const entry of history) {
          if (
            entry &&
            (entry.role === "user" || entry.role === "model") &&
            Array.isArray(entry.parts) &&
            entry.parts.length > 0
          ) {
            contents.push({ role: entry.role, parts: entry.parts });
          }
        }
      }

      contents.push({ role: "user", parts: [{ text: message.trim() }] });

      const result = await genAI.models.generateContent({
        model: "gemini-2.5-flash",
        contents,
        config: { systemInstruction, temperature: 0.2 },
      });

      const replyText =
        result?.text ??
        result?.candidates?.[0]?.content?.parts?.[0]?.text ??
        "No response generated";

      return res.json({ success: true, reply: replyText, response: replyText });
    } catch (error) {
      console.error("AI Chat error:", error.message);
      return res
        .status(500)
        .json({ error: "AI service unavailable. Please try again." });
    }
  });

  app.delete("/api/ai/chat/:sessionId", (req, res) => {
    res.json({ success: true });
  });
};

// ==================== COLLECTOR LOCATION (tracking) ====================

app.post("/api/collector/location", async (req, res) => {
  try {
    const { collectorId, latitude, longitude, requestId } = req.body;
    if (!collectorId || !latitude || !longitude || !requestId) {
      return res.status(400).json({
        error: "collectorId, latitude, longitude and requestId are required",
      });
    }

    // Broadcast collector's live location to citizen tracking this request
    io.to(`tracking:${requestId}`).emit("collector-location", {
      requestId,
      latitude,
      longitude,
      collectorId,
    });

    console.log(
      `🚛 Collector ${collectorId} location → request ${requestId}: (${latitude}, ${longitude})`,
    );
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Assign collector to request and notify citizen to start tracking
app.post("/api/requests/:requestId/assign", async (req, res) => {
  try {
    const { requestId } = req.params;
    const { collectorId, collectorName } = req.body;

    const pickupsDb = loadPickupsDB();
    const request = pickupsDb.requests.find(
      (r) => r.id === parseInt(requestId),
    );
    if (!request) return res.status(404).json({ error: "Request not found" });

    request.status = "assigned";
    request.collectorId = collectorId;
    savePickupsDB(pickupsDb);

    // Notify citizen — tells them to show the Track button
    io.to(request.userEmail).emit("pickup_assigned", {
      requestId: request.id,
      collectorId,
      collectorName: collectorName || "Your collector",
      status: "assigned",
    });

    // Notify collector
    io.to(`collector:${collectorId}`).emit("pickup_assigned", {
      requestId: request.id,
      userEmail: request.userEmail,
      kg: request.kg,
      status: "assigned",
    });

    console.log(
      `✅ Request #${requestId} assigned to collector ${collectorId}`,
    );
    res.json({ success: true, request });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Boot the server
startServer();
