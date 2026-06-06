const express = require("express");
const router = express.Router();
const {
  getWasteCategories,
  getMonthlyWaste,
  getWasteDiversion,
  getCollectorEfficiency,
  getEnvironmentalImpact,
  getAIInsights,
} = require("../controllers/analyticsController");
const { protect } = require("../middleware/auth");

router.get("/waste-categories", protect, getWasteCategories);
router.get("/monthly-waste", protect, getMonthlyWaste);
router.get("/waste-diversion", protect, getWasteDiversion);
router.get("/collector-efficiency", protect, getCollectorEfficiency);
router.get("/environmental-impact", protect, getEnvironmentalImpact);
router.get("/ai-insights", protect, getAIInsights);

module.exports = router;
