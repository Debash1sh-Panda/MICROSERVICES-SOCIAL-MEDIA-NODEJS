const mongoose = require("mongoose");

const searchSchema = new mongoose.Schema(
  {
    postId: String,
    userId: String,
    content: String,
    createdAt: Date,
  },
  { timestamps: true, versionKey: false }
);

searchSchema.index({ content: "text" });
searchSchema.index({ createdAt: -1 });

module.exports = mongoose.model("Search", searchSchema, "searches");
