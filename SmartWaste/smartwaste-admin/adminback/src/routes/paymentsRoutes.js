const express  = require("express");
const router   = express.Router();
const { createPayment, getPayments, getPaymentStats } = require("../controllers/paymentsController");

router.post("/",        createPayment);
router.get("/",         getPayments);
router.get("/stats",    getPaymentStats);

module.exports = router;
