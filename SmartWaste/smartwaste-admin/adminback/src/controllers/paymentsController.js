const { Payment } = require("../config/db");

// POST /api/payments
const createPayment = async (req, res) => {
  try {
    const { phone, amount, userEmail } = req.body;
    if (!phone || !amount) return res.status(400).json({ error: "Phone and amount required." });

    const transactionId = `TXN${Date.now()}${Math.random().toString(36).substr(2, 4).toUpperCase()}`;
    const payment = await Payment.create({
      phone, amount: parseFloat(amount),
      userEmail: userEmail || "", transactionId, status: "completed",
    });

    console.log(`💳 Payment #${payment.id} — ${amount} ETB via Telebirr (${phone})`);

    const io = req.app.get("io");
    if (io) {
      io.emit("payment-notification", {
        id: payment.id, amount, transactionId,
        message: `Payment of ${amount} ETB successful`,
      });
    }
    res.json({ success: true, payment: payment.get({ plain: true }) });
  } catch (err) { res.status(500).json({ error: err.message }); }
};

// GET /api/payments?userEmail=...
const getPayments = async (req, res) => {
  try {
    const { userEmail } = req.query;
    const where = userEmail ? { userEmail } : {};
    const payments = await Payment.findAll({ where, order: [["createdAt", "DESC"]], raw: true });
    res.json({ success: true, payments });
  } catch (err) { res.status(500).json({ error: err.message }); }
};

// GET /api/payments/stats?userEmail=...
const getPaymentStats = async (req, res) => {
  try {
    const { userEmail } = req.query;
    const where = userEmail ? { userEmail } : {};
    const payments = await Payment.findAll({ where, raw: true });

    const totalPaid = payments
      .filter((p) => p.status === "completed")
      .reduce((s, p) => s + (Number(p.amount) || 0), 0);

    res.json({
      success: true,
      stats: {
        totalPaid,
        totalTransactions: payments.length,
        completedTransactions: payments.filter((p) => p.status === "completed").length,
      },
    });
  } catch (err) { res.status(500).json({ error: err.message }); }
};

module.exports = { createPayment, getPayments, getPaymentStats };
