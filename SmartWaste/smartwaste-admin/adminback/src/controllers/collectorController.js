const { Collector } = require("../config/db");
const { Op } = require("sequelize");

// GET /api/admin/collectors
const getAllCollectors = async (req, res, next) => {
  try {
    const { page = 1, limit = 20, search = "", zone } = req.query;
    const where = {};

    if (search) {
      where[Op.or] = [
        { name: { [Op.iLike]: `%${search}%` } },
        { email: { [Op.iLike]: `%${search}%` } },
      ];
    }

    const { count, rows } = await Collector.findAndCountAll({
      where,
      order: [["createdAt", "DESC"]],
      limit: Number(limit),
      offset: (Number(page) - 1) * Number(limit),
      attributes: { exclude: ["password", "otp", "otp_expires"] },
      raw: true,
    });

    res.status(200).json({
      success: true,
      total: count,
      page: Number(page),
      pages: Math.ceil(count / Number(limit)),
      data: rows,
    });
  } catch (error) {
    next(error);
  }
};

// GET /api/admin/collectors/:id
const getCollectorById = async (req, res, next) => {
  try {
    const collector = await Collector.findByPk(req.params.id, {
      attributes: { exclude: ["password", "otp", "otp_expires"] },
      raw: true,
    });
    if (!collector)
      return res
        .status(404)
        .json({ success: false, message: "Collector not found." });

    res.status(200).json({ success: true, data: collector });
  } catch (error) {
    next(error);
  }
};

// PUT /api/admin/collectors/:id/approve
const approveCollector = async (req, res, next) => {
  try {
    const [updated] = await Collector.update(
      { status: "approved" },
      { where: { id: req.params.id } },
    );
    if (!updated)
      return res
        .status(404)
        .json({ success: false, message: "Collector not found." });

    res.status(200).json({ success: true, message: "Collector approved." });
  } catch (error) {
    next(error);
  }
};

// PUT /api/admin/collectors/:id/reject
const rejectCollector = async (req, res, next) => {
  try {
    const { reason } = req.body;
    if (!reason?.trim())
      return res
        .status(400)
        .json({ success: false, message: "Rejection reason is required." });

    const [updated] = await Collector.update({ where: { id: req.params.id } });
    if (!updated)
      return res
        .status(404)
        .json({ success: false, message: "Collector not found." });

    res.status(200).json({ success: true, message: "Collector rejected." });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getAllCollectors,
  getCollectorById,
  approveCollector,
  rejectCollector,
};
