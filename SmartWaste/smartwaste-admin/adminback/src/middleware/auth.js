const jwt = require("jsonwebtoken");
const { Admin, User } = require("../config/db");

// Admin-only guard — used by all /api/admin/* routes
const protect = async (req, res, next) => {
  try {
    let token;
    if (req.headers.authorization?.startsWith("Bearer"))
      token = req.headers.authorization.split(" ")[1];

    if (!token)
      return res
        .status(401)
        .json({
          success: false,
          message: "Not authorized. No token provided.",
        });

    const decoded = jwt.verify(token, process.env.JWT_SECRET || "dev_secret");

    // Try admin first, then citizen
    let admin = await Admin.findByPk(decoded.id, { raw: true });
    if (!admin)
      return res
        .status(401)
        .json({ success: false, message: "Admin account not found." });

    req.admin = admin;
    next();
  } catch {
    return res
      .status(401)
      .json({ success: false, message: "Invalid or expired token." });
  }
};

// Citizen guard — used by /api/requests, /api/notifications, etc.
const protectCitizen = async (req, res, next) => {
  try {
    let token;
    if (req.headers.authorization?.startsWith("Bearer"))
      token = req.headers.authorization.split(" ")[1];

    if (!token)
      return res
        .status(401)
        .json({
          success: false,
          message: "Not authorized. No token provided.",
        });

    const decoded = jwt.verify(token, process.env.JWT_SECRET || "dev_secret");

    const user = await User.findByPk(decoded.id, { raw: true });
    if (!user)
      return res
        .status(401)
        .json({ success: false, message: "User account not found." });

    req.user = user;
    next();
  } catch {
    return res
      .status(401)
      .json({ success: false, message: "Invalid or expired token." });
  }
};

module.exports = { protect, protectCitizen };
