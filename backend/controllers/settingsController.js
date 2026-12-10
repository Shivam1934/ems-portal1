import Settings from "../models/Settings.js";
import Holiday from "../models/Holiday.js";
import User from "../models/User.js";

export const getSettings = async (req, res) => {
  try {
    let s = await Settings.findOne();
    if (!s) s = await Settings.create({});
    res.json({ success: true, data: s });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

export const updateSettings = async (req, res) => {
  try {
    let s = await Settings.findOne();
    if (!s) s = new Settings();
    Object.assign(s, req.body);
    await s.save();
    res.json({ success: true, data: s });
  } catch (err) {
    res.status(400).json({ success: false, message: err.message });
  }
};

// Holidays
export const getHolidays = async (req, res) => {
  try {
    const year = req.query.year || new Date().getFullYear();
    const h = await Holiday.find({ year: parseInt(year) }).sort({ date: 1 });
    res.json({ success: true, data: h });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

export const createHoliday = async (req, res) => {
  try {
    const { date, name } = req.body;
    const year = parseInt(date.slice(0, 4));
    const h = await Holiday.create({ date, name, year });
    res.status(201).json({ success: true, data: h });
  } catch (err) {
    if (err.code === 11000)
      return res.status(400).json({ success: false, message: "Holiday already exists for this date" });
    res.status(400).json({ success: false, message: err.message });
  }
};

export const deleteHoliday = async (req, res) => {
  try {
    await Holiday.findByIdAndDelete(req.params.id);
    res.json({ success: true, data: {} });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// User management (Admin only)
export const getUsers = async (req, res) => {
  try {
    const users = await User.find().select("-password").sort({ createdAt: -1 });
    res.json({ success: true, data: users });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

export const createUser = async (req, res) => {
  try {
    const user = await User.create(req.body);
    res.status(201).json({ success: true, data: { ...user.toObject(), password: undefined } });
  } catch (err) {
    if (err.code === 11000)
      return res.status(400).json({ success: false, message: "Email already exists" });
    res.status(400).json({ success: false, message: err.message });
  }
};

export const updateUser = async (req, res) => {
  try {
    const { password, ...rest } = req.body;
    const user = await User.findByIdAndUpdate(req.params.id, rest, { new: true }).select("-password");
    if (!user) return res.status(404).json({ success: false, message: "Not found" });
    if (password) {
      user.password = password;
      await user.save();
    }
    res.json({ success: true, data: user });
  } catch (err) {
    res.status(400).json({ success: false, message: err.message });
  }
};
