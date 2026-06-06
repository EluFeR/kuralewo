const express = require("express");
const router = express.Router();
const {
  getRequests,
  createRequest,
  getRequestById,
} = require("../controllers/requestsController");

router.get("/",     getRequests);
router.post("/",    createRequest);
router.get("/:id",  getRequestById);

module.exports = router;
