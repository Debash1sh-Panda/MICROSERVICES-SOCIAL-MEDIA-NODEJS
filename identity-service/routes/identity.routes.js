const express = require("express");
const {
  registration,
  login,
  logout,
} = require("../controllers/identity.controller");
const router = express.Router();

router.post("/register", registration);
router.post("/login", login);
router.post("/logout", logout);
module.exports = router;
