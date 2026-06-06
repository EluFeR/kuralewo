const { Notification, PickupRequest } = require("../config/db");

// GET /api/notifications?userEmail=...
const getNotifications = async (req, res) => {
  try {
    const { userEmail } = req.query;
    if (!userEmail) return res.status(400).json({ error: "userEmail required." });
    const notifs = await Notification.findAll({
      where: { userEmail }, order: [["createdAt", "DESC"]], raw: true,
    });
    res.json({ success: true, notifications: notifs });
  } catch (err) { res.status(500).json({ error: err.message }); }
};

// PUT /api/notifications/:id/approve
const approveNotification = async (req, res) => {
  try {
    const notif = await Notification.findByPk(req.params.id);
    if (!notif) return res.status(404).json({ error: "Notification not found." });

    await notif.update({ status: "approved" });
    if (notif.pickupId) {
      await PickupRequest.update({ status: "approved" }, { where: { id: notif.pickupId } });
    }

    const plain = notif.get({ plain: true });
    const io = req.app.get("io");
    if (io) {
      io.to(notif.userEmail).emit("notification-update", plain);
      io.emit("notification-update", plain);
    }
    res.json({ success: true, notification: plain });
  } catch (err) { res.status(500).json({ error: err.message }); }
};

// PUT /api/notifications/:id/reject
const rejectNotification = async (req, res) => {
  try {
    const notif = await Notification.findByPk(req.params.id);
    if (!notif) return res.status(404).json({ error: "Notification not found." });

    await notif.update({ status: "rejected" });
    if (notif.pickupId) {
      await PickupRequest.update({ status: "rejected" }, { where: { id: notif.pickupId } });
    }

    const plain = notif.get({ plain: true });
    const io = req.app.get("io");
    if (io) {
      io.to(notif.userEmail).emit("notification-update", plain);
      io.emit("notification-update", plain);
    }
    res.json({ success: true, notification: plain });
  } catch (err) { res.status(500).json({ error: err.message }); }
};

module.exports = { getNotifications, approveNotification, rejectNotification };
