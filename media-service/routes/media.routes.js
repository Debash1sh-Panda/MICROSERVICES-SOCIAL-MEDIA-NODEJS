const express = require("express");
const isAuth = require("../middlewares/isAuthenticated.middleware");
const { uploadMedia, getMedia, getMediaByPubId, deleteMediaByPubId } = require("../controllers/media.controller");
const multer = require("multer");
const router = express.Router();

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024 },
}).single("file");

router.post("/create", isAuth, upload, uploadMedia);
router.get("/", isAuth, getMedia);
router.get("/:publicid", isAuth, getMediaByPubId);
router.delete("/:publicid", isAuth, deleteMediaByPubId);

module.exports = router;
