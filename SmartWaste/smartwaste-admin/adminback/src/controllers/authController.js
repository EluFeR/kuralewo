const jwt = require("jsonwebtoken");
const bcrypt = require("bcryptjs");
const { Admin } = require("../config/db");

const signToken = (id) =>
  jwt.sign({ id }, process.env.JWT_SECRET || "dev_secret", {
    expiresIn: process.env.JWT_EXPIRES_IN || "7d",
  });

// POST /api/auth/admin/signup
const signup = async (req, res, next) => {
  try {
    const { name, email, password } = req.body;
    if (!name || !email || !password)
      return res
        .status(400)
        .json({
          success: false,
          message: "Name, email and password are required.",
        });

    const existing = await Admin.findOne({ where: { email } });
    if (existing)
      return res
        .status(409)
        .json({
          success: false,
          message: "An admin with this email already exists.",
        });

    const hashed = await bcrypt.hash(password, 12);
    const admin = await Admin.create({
      name,
      email,
      password: hashed,
      role: "admin",
    });

    const token = signToken(admin.id);

    res.status(201).json({
      success: true,
      token,
      user: {
        id: admin.id,
        name: admin.name,
        email: admin.email,
        role: admin.role,
      },
    });
  } catch (error) {
    next(error);
  }
};

// POST /api/auth/admin/login
const login = async (req, res, next) => {
  try {
    const { email, password } = req.body;
    if (!email || !password)
      return res
        .status(400)
        .json({ success: false, message: "Email and password are required." });

    const admin = await Admin.findOne({ where: { email } });
    if (!admin || !(await bcrypt.compare(password, admin.password)))
      return res
        .status(401)
        .json({ success: false, message: "Invalid email or password." });

    await Admin.update({ lastLogin: new Date() }, { where: { id: admin.id } });
    const token = signToken(admin.id);

    res.status(200).json({
      success: true,
      token,
      user: {
        id: admin.id,
        name: admin.name,
        email: admin.email,
        role: admin.role,
      },
    });
  } catch (error) {
    next(error);
  }
};

// POST /api/auth/admin/logout
const logout = (req, res) => {
  res.status(200).json({ success: true, message: "Logged out successfully." });
};

// GET /api/auth/admin/profile
const getProfile = async (req, res, next) => {
  try {
    const admin = await Admin.findByPk(req.admin.id, {
      attributes: { exclude: ["password"] },
      raw: true,
    });
    res.status(200).json({ success: true, admin });
  } catch (error) {
    next(error);
  }
};

module.exports = { signup, login, logout, getProfile };
