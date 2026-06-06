const { PickupRequest, Notification } = require("../config/db");

// GET /api/requests?userEmail=...
const getRequests = async (req, res) => {
  try {
    const { userEmail } = req.query;
    const where = userEmail ? { userEmail } : {};
    const pickups = await PickupRequest.findAll({ where, order: [["createdAt", "DESC"]], raw: true });
    res.json({ success: true, requests: pickups });
  } catch (err) { res.status(500).json({ error: err.message }); }
};

// POST /api/requests
const createRequest = async (req, res) => {
  try {
    const { kg, userEmail, wasteTypes, weights, material, notes, recurring } = req.body;
    if (!kg) return res.status(400).json({ error: "kg required." });

    const totalKg = parseFloat(kg) ||
      (weights ? Object.values(weights).reduce((s, v) => s + (parseFloat(v) || 0), 0) : 0);
    const primaryMaterial = material || (Array.isArray(wasteTypes) && wasteTypes[0]) || "Mixed";
    const price = totalKg * 3;

    const newRequest = await PickupRequest.create({
      userEmail, kg: totalKg, material: primaryMaterial,
      wasteTypes: wasteTypes || [primaryMaterial],
      notes: notes || "", recurring: recurring || null,
      status: "pending",
    });

    const notification = await Notification.create({
      pickupId: newRequest.id, userEmail,
      kg: totalKg, price, status: "pending", type: "price_notification",
    });

    const io = req.app.get("io");
    if (io) {
      io.emit("price-notification", {
        id: notification.id, pickupId: newRequest.id, kg: totalKg, price,
        message: `Pickup approved for ${totalKg}kg. Price: ${price} ETB`,
      });
    }

    console.log(`🗑️  Request #${newRequest.id} → ${totalKg}kg → Price: ${price} ETB`);
    res.json({ success: true, request: newRequest.get({ plain: true }), notification: notification.get({ plain: true }) });
  } catch (err) { res.status(500).json({ error: err.message }); }
};

// GET /api/requests/:id
const getRequestById = async (req, res) => {
  try {
    const pickup = await PickupRequest.findByPk(req.params.id, { raw: true });
    if (!pickup) return res.status(404).json({ error: "Request not found." });
    res.json({ success: true, request: pickup });
  } catch (err) { res.status(500).json({ error: err.message }); }
};

module.exports = { getRequests, createRequest, getRequestById };
