require("dotenv").config();
const bcrypt = require("bcryptjs");
const { sequelize, Admin, initDB } = require("../config/db");

const seed = async () => {
  await initDB();

  const hashedPassword = await bcrypt.hash("Admin@123", 12);

  const [admin, created] = await Admin.findOrCreate({
    where: { email: "admin@smartwaste.com" },
    defaults: {
      name: "System Administrator",
      email: "admin@smartwaste.com",
      password: hashedPassword,
      role: "admin",
    },
  });

  if (created) {
    console.log("✅ Admin account created!");
  } else {
    console.log("ℹ️  Admin already exists — skipping.");
  }

  console.log("─────────────────────────────");
  console.log("Admin credentials:");
  console.log("  Email:    admin@smartwaste.com");
  console.log("  Password: Admin@123");
  console.log("─────────────────────────────");

  await sequelize.close();
};

seed().catch((err) => {
  console.error("Seed failed:", err.message);
  process.exit(1);
});
