const jwt = require("jsonwebtoken");
const logger = require("../utils/logger.utils");

const isAuth = (req, res, next) => {
  try {
    const authHeader = req.headers.Authorization || req.headers.authorization;
    const token =
      authHeader && authHeader.startsWith("Bearer ")
        ? authHeader.split(" ")[1]
        : null;

    // Check if the token exists
    if (!token) {
      return res.status(401).json({
        success: false,
        message: "Authentication failed. Access token missing.",
      });
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    if (!decoded || !decoded.id) {
      return res.status(401).json({
        success: false,
        message: "Authentication failed. Invalid or tampered token.",
      });
    }

    // Attach user data to the request object
    req.user = {
      id: decoded.id,
    };

    // Continue to the next middleware
    next();
  } catch (error) {
    // Handle token-specific errors
    if (error.name === "TokenExpiredError") {
      return res.status(401).json({
        success: false,
        message: "Authentication failed. Access token has expired.",
      });
    }
    if (error.name === "JsonWebTokenError") {
      return res.status(401).json({
        success: false,
        message: "Authentication failed. Invalid token.",
      });
    }

    // Log unexpected errors
    logger.error("Error in isAuthenticated middleware:", error.message);
    return res.status(500).json({
      success: false,
      message: "Internal server error during authentication.",
    });
  }
};

module.exports = isAuth;
