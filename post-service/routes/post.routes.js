const express = require("express");
const {
  getPost,
  createpost,
  getPostById,
  deletePost,
  updatePost,
  getAllPost,
} = require("../controllers/post.controller");
const isAuth = require("../middlewares/isAuthenticated.middleware");
const router = express.Router();

router.post("/create", isAuth, createpost);
router.get("/get-posts", isAuth, getPost);
router.get("/get-all-posts", getAllPost);
router.get("/get-post/:postid", isAuth, getPostById);
router.put("/update/:postid", isAuth, updatePost);
router.delete("/delete-post/:postid", isAuth, deletePost);

module.exports = router;
