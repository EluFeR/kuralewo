const express = require("express");
const router  = express.Router();
const { chat, clearSession } = require("../controllers/aiController");

router.post("/chat",           chat);
router.delete("/chat/:sessionId", clearSession);

module.exports = router;
