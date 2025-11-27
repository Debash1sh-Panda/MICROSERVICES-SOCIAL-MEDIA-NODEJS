const express = require("express");
const isAuth = require("../middlewares/isAuthenticated.middleware");
const { searchPost } = require("../controllers/search.controller");
const router = express.Router();

router.get("/search-post", searchPost);

module.exports = router;
