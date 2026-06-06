const bcrypt = require("bcryptjs");
const jwt    = require("jsonwebtoken");
const path   = require("path");
const fs     = require("fs");
const { User } = require("../config/db");

const signToken = (id) =>
  jwt.sign({ id }, process.env.JWT_SECRET || "dev_secret", {
    expiresIn: process.env.JWT_EXPIRES_IN || "7d",
  });

const otpStore = {};

// POST /api/auth/login
const login = async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password)
      return res.status(400).json({ error: "Email and password are required." });

    const user = await User.findOne({ where: { email } });
    if (!user || user.isVerified === false)
      return res.status(400).json({ error: "User not found or not verified." });

    const passwordOk = user.password?.startsWith("$2")
      ? await bcrypt.compare(password, user.password)
      : password === user.password;
    if (!passwordOk) return res.status(400).json({ error: "Wrong password." });

    await User.update({ lastLogin: new Date() }, { where: { id: user.id } });

    const token = signToken(user.id);
    res.json({
      success: true, token,
      user: {
        id: user.id, name: user.name, email: user.email, role: user.role,
        phone: user.phone || null, avatar: user.avatar || null,
        latitude: user.latitude ?? null, longitude: user.longitude ?? null,
        isVerified: user.isVerified,
      },
    });
  } catch (err) { res.status(500).json({ error: err.message }); }
};

// POST /api/auth/send-otp
const sendOtp = async (req, res) => {
  try {
    const { name, email, phone, latitude, longitude } = req.body;
    if (!name || !email) return res.status(400).json({ error: "Name & email required." });
    if (latitude == null || longitude == null)
      return res.status(400).json({ error: "Location (latitude & longitude) is required." });

    const existing = await User.findOne({ where: { email, isVerified: true } });
    if (existing) return res.status(400).json({ error: "Email already registered." });

    const otp = String(Math.floor(100000 + Math.random() * 900000));
    otpStore[email] = { otp, name, phone, latitude, longitude, expiresAt: Date.now() + 10 * 60 * 1000 };

    console.log(`\n🔥 OTP ${otp} → ${email} | 📍 (${latitude}, ${longitude})\n`);
    res.json({
      success: true,
      message: "OTP sent. Check server console (dev mode).",
      devOtp: process.env.NODE_ENV !== "production" ? otp : undefined,
    });
  } catch (err) { res.status(500).json({ error: err.message }); }
};

// POST /api/auth/verify-otp
const verifyOtp = async (req, res) => {
  try {
    const { email, otp, password } = req.body;
    if (!email || !otp || !password)
      return res.status(400).json({ error: "Email, OTP and password required." });

    const record = otpStore[email];
    if (!record) return res.status(400).json({ error: "No OTP found. Request a new one." });
    if (Date.now() > record.expiresAt) return res.status(400).json({ error: "OTP expired." });
    if (record.otp !== String(otp)) return res.status(400).json({ error: "Invalid OTP." });

    const hashed = await bcrypt.hash(password, 12);

    // Remove any unverified placeholder
    await User.destroy({ where: { email, isVerified: false } });

    const newUser = await User.create({
      name: record.name, email,
      phone: record.phone || "", password: hashed,
      role: "citizen", city: "",
      latitude: record.latitude || null, longitude: record.longitude || null,
      isVerified: true, avatar: null,
    });

    delete otpStore[email];
    console.log(`✅ Signup ${newUser.name} | 📍 (${newUser.latitude}, ${newUser.longitude})`);
    res.json({ success: true });
  } catch (err) { res.status(500).json({ error: err.message }); }
};

// PUT /api/auth/update-profile
const updateProfile = async (req, res) => {
  try {
    const { email, name, newEmail, phone, latitude, longitude } = req.body;
    if (!email) return res.status(400).json({ error: "Email required." });

    const user = await User.findOne({ where: { email } });
    if (!user) return res.status(404).json({ error: "User not found." });

    if (newEmail && newEmail !== email) {
      const taken = await User.findOne({ where: { email: newEmail } });
      if (taken) return res.status(400).json({ error: "Email already in use." });
    }

    await User.update({
      name:      name      || user.name,
      email:     newEmail  || email,
      phone:     phone     || user.phone,
      latitude:  latitude  ?? user.latitude,
      longitude: longitude ?? user.longitude,
    }, { where: { id: user.id } });

    const updated = await User.findByPk(user.id);
    res.json({
      success: true,
      user: {
        id: updated.id, name: updated.name, email: updated.email, role: updated.role,
        avatar: updated.avatar || null, phone: updated.phone || null,
        latitude: updated.latitude ?? null, longitude: updated.longitude ?? null,
      },
    });
  } catch (err) { res.status(500).json({ error: err.message }); }
};

// POST /api/auth/upload-avatar
const uploadAvatar = async (req, res) => {
  try {
    const { email } = req.body;
    if (!email) return res.status(400).json({ error: "Email required." });

    const user = await User.findOne({ where: { email } });
    if (!user) return res.status(404).json({ error: "User not found." });

    if (user.avatar) {
      const oldPath = user.avatar.replace(`http://localhost:${process.env.PORT || 5000}/`, "");
      if (fs.existsSync(oldPath)) fs.unlinkSync(oldPath);
    }

    const avatarUrl = `http://localhost:${process.env.PORT || 5000}/uploads/avatars/${req.file.filename}`;
    await User.update({ avatar: avatarUrl }, { where: { id: user.id } });

    console.log(`🖼️  Avatar updated for ${email}`);
    res.json({ success: true, avatarUrl });
  } catch (err) { res.status(500).json({ error: err.message }); }
};

module.exports = { login, sendOtp, verifyOtp, updateProfile, uploadAvatar };
