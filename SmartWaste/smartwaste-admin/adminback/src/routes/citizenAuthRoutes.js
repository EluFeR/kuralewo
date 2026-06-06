const express  = require("express");
const multer   = require("multer");
const path     = require("path");
const fs       = require("fs");
const router   = express.Router();
const { login, sendOtp, verifyOtp, updateProfile, uploadAvatar } = require("../controllers/citizenAuthController");

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const dir = "uploads/avatars";
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
    cb(null, dir);
  },
  filename: (req, file, cb) => {
    cb(null, `avatar-${Date.now()}${path.extname(file.originalname)}`);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 2 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    ["image/jpeg", "image/png", "image/webp"].includes(file.mimetype)
      ? cb(null, true)
      : cb(new Error("Images only (jpeg, png, webp)"));
  },
});

router.post("/login",          login);
router.post("/send-otp",       sendOtp);
router.post("/verify-otp",     verifyOtp);
router.put("/update-profile",  updateProfile);
router.post("/upload-avatar",  upload.single("avatar"), uploadAvatar);

module.exports = router;
