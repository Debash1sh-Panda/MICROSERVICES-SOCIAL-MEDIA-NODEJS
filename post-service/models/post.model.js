const mongoose = require("mongoose");

const postSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    title: String,
    description: String,
    mediaIds: [String],
  },
  { timestamps: true, versionKey: false }
);

postSchema.index({ description: "text", title: "text" });

module.exports = mongoose.model("Post", postSchema, "posts");
