const {
  generateAccessToken,
  generateRefreshToken,
} = require("../helpers/genjsontoken.helper.js");
const userModels = require("../models/user.models.js");
const logger = require("../utils/logger.utils.js");
const {
  validationRegistration,
  validationLogin,
} = require("../utils/validation.utils.js");

//user registration
exports.registration = async (req, res) => {
  logger.info("Registration endpoint hit...");
  try {
    const { error } = validationRegistration(req.body);
    if (error) {
      logger.warn("Validation error", error.details[0].message);
      return res.status(400).json({
        success: false,
        message: error.details[0].message,
      });
    }

    const { name, email, password } = req.body;

    const user = await userModels.findOne({ email: email });

    if (user) {
      logger.warn("user already exists...");
      return res.status(400).json({
        status: false,
        message: "User already exist, please login!",
      });
    }

    const details = new userModels({
      name,
      email,
      password,
    });

    logger.info("user saved succefully...");

    const token = generateAccessToken(details);

    user.refreshToken = generateRefreshToken(details);
    await details.save();

    return res.status(200).json({
      success: true,
      message: "user registration successfully",
      user_details: details,
      access_token: token,
    });
  } catch (error) {
    logger.warn(`Error at registering time...${error}`);
    return res.status(500).json({
      success: false,
      message: "Error at registering time",
    });
  }
};

// user login
exports.login = async (req, res) => {
  try {
    const { error } = validationLogin(req.body);
    if (error) {
      logger.warn("Validation error", error.details[0].message);
      return res.status(400).json({
        success: false,
        message: error.details[0].message,
      });
    }
    const { email, password } = req.body;

    if (!(email && password)) {
      return res.status(400).json({
        success: false,
        message: "Both fields are required",
      });
    }

    const user = await userModels.findOne({ email: email });

    if (!user) {
      logger.warn("user not exists, please register...");
      return res.status(400).json({
        status: false,
        message: "User not exists, please register",
      });
    }

    const isValidPassword = await user.comparePassword(password);
    if (!isValidPassword) {
      logger.warn("Invalid Password...");
      return res.status(400).json({
        status: false,
        message: "Invalid Password...",
      });
    }

    const access_token = generateAccessToken(user);

    user.refreshToken = generateRefreshToken(user);
    await user.save();

    return res.status(200).json({
      success: true,
      message: `Welcome back ${user?.name}`,
      user,
      access_token,
    });
  } catch (error) {
    logger.warn(`Error at logining time...${error}`);
    return res.status(500).json({
      success: false,
      message: "Error at logining time",
    });
  }
};

// user logout
exports.logout = async (req, res) => {
  try {
    const user = await userModels.findOne({ email: req.body.email });

    if (!user) {
      logger.warn(`User not found or not authenticated user`);
      return res.status(404).json({
        success: false,
        message: "User not found or not authenticated user",
      });
    }

    if (!user.refreshToken) {
      return res.status(404).json({
        success: false,
        message: "User already logout",
      });
    }

    user.refreshToken = null;
    await user.save();

    return res.status(200).json({
      success: true,
      message: "Logout successfully",
    });
  } catch (error) {
    logger.warn(`Error at logingout time...${error}`);
    return res.status(500).json({
      success: false,
      message: "Error at logingout time",
    });
  }
};
