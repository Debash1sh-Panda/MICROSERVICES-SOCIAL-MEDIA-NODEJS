const searchModel = require("../models/search.model");

async function invalidateSearchCache(req, input) {
  const cache_keys = await req.redisClient.keys("search:*");
  if (cache_keys.length > 0) {
    await req.redisClient.del(cache_keys);
  }
}

const handlePostCreated = async (event) => {
  console.log("Handling post.created event:", event);
  const { postId, userId, content, createdAt } = event;
  try {
    const newMedia = new searchModel({
      postId,
      userId,
      content,
      createdAt,
    });
    await newMedia.save();
    await invalidateSearchCache(req, newMedia._id.toString());
    console.log("Post document created for search:", postId);
  } catch (error) {
    console.log("search post creation error", error);
  }
};

const handlePostDeleted = async (event) => {
  console.log("Handling post.deleted event:", event);
  try {
    const { postId } = event;
    await searchModel.findOneAndDelete({ postId });
    await invalidateSearchCache(req, newMedia._id.toString());
    console.log("Post document deleted from search:", postId);
  } catch (error) {
    console.log("search post deletion error", error);
  }
};

module.exports = { handlePostCreated, handlePostDeleted };
