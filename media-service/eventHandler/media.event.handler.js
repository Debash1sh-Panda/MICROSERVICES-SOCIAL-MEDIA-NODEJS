const { deleteMediaFromCloudinary } = require("../configs/cloudinary.config");
const mediaModels = require("../models/media.models");

const handlePostDeleted = async (event) => {
  console.log("Handling post.deleted event:", event);
  const { postId, mediaIds } = event;
  try {
    const mediaToDelete = await mediaModels.find({ _id: { $in: mediaIds } });
    if (mediaToDelete.length > 0) {
      for (const media of mediaToDelete) {
        await deleteMediaFromCloudinary(media.publicId);
        await mediaModels.findByIdAndDelete(media._id);
      }
    }
  } catch (error) {
    console.log("media post deletion error", error);
  }
};

module.exports = { handlePostDeleted };
