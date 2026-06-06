const { User } = require("../config/db");
const { Op } = require("sequelize");

// GET /api/admin/citizens
const getAllCitizens = async (req, res, next) => {
  try {
    const { page = 1, limit = 20, search = "", isActive } = req.query;
    const where = { role: "citizen" };
    if (search) {
      where[Op.or] = [
        { name: { [Op.iLike]: `%${search}%` } },
        { email: { [Op.iLike]: `%${search}%` } },
      ];
    }
    if (isActive !== undefined) where.isVerified = isActive === "true";

    const { count, rows } = await User.findAndCountAll({
      where, order: [["createdAt", "DESC"]],
      limit: Number(limit), offset: (page - 1) * limit,
      attributes: { exclude: ["password", "otp", "otp_expires"] },
      raw: true,
    });

    res.status(200).json({
      success: true, total: count,
      page: Number(page), pages: Math.ceil(count / limit),
      data: rows,
    });
  } catch (error) { next(error); }
};

// GET /api/admin/citizens/:id
const getCitizenById = async (req, res, next) => {
  try {
    const citizen = await User.findOne({
      where: { id: req.params.id, role: "citizen" },
      attributes: { exclude: ["password", "otp", "otp_expires"] },
      raw: true,
    });
    if (!citizen) return res.status(404).json({ success: false, message: "Citizen not found." });
    res.status(200).json({ success: true, data: citizen });
  } catch (error) { next(error); }
};

module.exports = { getAllCitizens, getCitizenById };
