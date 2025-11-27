const jwt = require("jsonwebtoken");
exports.generateAccessToken = (payload) => {
  try {
    return jwt.sign(
      {
        id: payload._id,
      },
      process.env.JWT_SECRET,
      { expiresIn: "7d" }
    );
  } catch (error) {
    console.error("Error generating access token:", error);
    throw new Error("Failed to generate access token.");
  }
};

exports.generateRefreshToken = (payload) => {
  try {
    return jwt.sign(
      {
        id: payload._id,
      },
      process.env.JWT_SECRET,
      {expiresIn : "30d"}
    );
  } catch (error) {
    console.error("Error generating refresh token:", error);
    throw new Error("Failed to generate refresh token.");
  }
};
