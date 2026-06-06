const express  = require("express");
const router   = express.Router();
const { getNotifications, approveNotification, rejectNotification } = require("../controllers/notificationsController");

router.get("/",              getNotifications);
router.put("/:id/approve",   approveNotification);
router.put("/:id/reject",    rejectNotification);

module.exports = router;
