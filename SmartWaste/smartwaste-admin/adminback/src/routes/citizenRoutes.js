const express = require("express");
const router = express.Router();
const { getAllCitizens, getCitizenById } = require("../controllers/citizenController");
const { protect } = require("../middleware/auth");

router.get("/", protect, getAllCitizens);
router.get("/:id", protect, getCitizenById);

module.exports = router;
