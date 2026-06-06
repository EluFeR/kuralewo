const express = require("express");
const router = express.Router();
const {
  getAllCollectors,
  getCollectorById,
  approveCollector,
  rejectCollector,
} = require("../controllers/collectorController");
const { protect } = require("../middleware/auth");

router.get("/", protect, getAllCollectors);
router.get("/:id", protect, getCollectorById);
router.put("/:id/approve", protect, approveCollector);
router.put("/:id/reject", protect, rejectCollector);

module.exports = router;
