const { publishEvent } = require("../config/rabbitmq.config.js");
const postModel = require("../models/post.model");
const logger = require("../utils/logger.utils.js");
const { validationPostCreation } = require("../utils/validation.utils.js");

async function invalidatePostCache(req, input) {
  const cache_keys = await req.redisClient.keys("posts:*");
  if (cache_keys.length > 0) {
    await req.redisClient.del(cache_keys);
  }
}

exports.createpost = async (req, res) => {
  try {
    const { error } = validationPostCreation(req.body);
    if (error) {
      logger.warn("Validation error", error.details[0].message);
      return res.status(400).json({
        success: false,
        message: error.details[0].message,
      });
    }

    const { title, description } = req.body;

    const newPost = new postModel({
      user: req.user.id,
      title,
      description,
    });

    await newPost.save();

    // publish post creation event to RabbitMQ
    await publishEvent("post.created", {
      postId: newPost._id.toString(),
      userId: req.user.id,
      content: newPost.title + " " + newPost.description,
      createdAt: newPost.createdAt,
    });

    await invalidatePostCache(req, newPost._id.toString());

    return res.status(200).json({
      success: true,
      message: "Post created successfully",
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Error creating post",
      error: error.message,
    });
  }
};

exports.getPost = async (req, res) => {
  try {
    const { page = 1, pageSize = 10, search = "" } = req.query;

    const pageNum = parseInt(page);
    const pageSizeNum = parseInt(pageSize);
    const skip = (pageNum - 1) * pageSizeNum;

    const cache_key = `posts:${req.user.id}`;
    const cache_posts = await req.redisClient.get(cache_key);

    if (cache_posts) {
      return res.json(JSON.parse(cache_posts));
    }

    const query = {
      user: req.user.id,
    };

    const totalCount = await postModel.countDocuments();

    if (search.trim()) {
      query.$text = { $search: search.trim() };
    }

    const posts = await postModel
      .find(query)
      .skip(skip)
      .limit(pageSizeNum)
      .sort({ createdAt: -1 });

    if (!posts || posts.length === 0) {
      return res.status(404).json({
        success: false,
        message: "Post not found",
        posts,
      });
    }

    const post_results = {
      success: true,
      message: "All post details fetched",
      posts,
      pagination: {
        page: pageNum,
        pageSize: pageSizeNum,
        totalCount,
        totalPages: Math.ceil(totalCount / pageSizeNum),
      },
    };

    await req.redisClient.setex(cache_key, 300, JSON.stringify(post_results));

    return res.status(200).json({
      post_results,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Error getting post",
      error: error.message,
    });
  }
};

exports.getPostById = async (req, res) => {
  try {
    const cache_key = `posts:${req.params.postid}`;
    const cache_posts = await req.redisClient.get(cache_key);

    if (cache_posts) {
      return res.json(JSON.parse(cache_posts));
    }

    const posts = await postModel.findOne({
      _id: req.params.postid,
      user: req.user.id,
    });

    if (!posts || posts.length === 0) {
      return res.status(404).json({
        success: false,
        message: "Post not found",
      });
    }

    await req.redisClient.setex(cache_key, 300, JSON.stringify(posts));

    return res.status(200).json({
      success: true,
      message: "Specific post details fetched",
      posts,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Error getting specific post",
      error: error.message,
    });
  }
};

exports.updatePost = async (req, res) => {
  try {
    const { title, description } = req.body;

    const posts = await postModel.findById(req.params.postid);

    if (!posts || posts.length === 0) {
      return res.status(404).json({
        success: false,
        message: "Post not found",
      });
    }

    let update_post = {};

    if (title) {
      update_post.title = title;
    }
    if (description) {
      update_post.description = description;
    }

    const updated_post = await postModel.findByIdAndUpdate(
      req.params.postid,
      { $set: update_post },
      { new: true }
    );

    await invalidatePostCache(req, updated_post._id.toString());

    return res.status(200).json({
      success: true,
      message: "Specific post details updated",
      updated_post,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Error updating specific post",
      error: error.message,
    });
  }
};

exports.deletePost = async (req, res) => {
  try {
    const posts = await postModel.findOneAndDelete({
      _id: req.params.postid,
      user: req.user.id,
    });

    if (!posts || posts.length === 0) {
      return res.status(404).json({
        success: false,
        message: "Post not found",
      });
    }

    // publish post deletion event to RabbitMQ
    await publishEvent("post.deleted", {
      postId: posts._id.toString(),
      userId: req.user.id,
      mediaIds: posts.mediaIds || [],
    });

    await invalidatePostCache(req, posts._id.toString());

    return res.status(200).json({
      success: true,
      message: "Post deleted successfully",
      posts,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Error deleting post",
      error: error.message,
    });
  }
};

exports.getAllPost = async (req, res) => {
  try {
    const { page = 1, pageSize = 10, search = "" } = req.query;

    const pageNum = parseInt(page);
    const pageSizeNum = parseInt(pageSize);
    const skip = (pageNum - 1) * pageSizeNum;

    const cache_key = `posts:${page}:${pageSizeNum}`;
    const cache_posts = await req.redisClient.get(cache_key);

    if (cache_posts) {
      return res.json(JSON.parse(cache_posts));
    }

    const query = {};

    const totalCount = await postModel.countDocuments();

    if (search.trim()) {
      query.$text = { $search: search.trim() };
    }

    const posts = await postModel
      .find(query)
      .skip(skip)
      .limit(pageSizeNum)
      .sort({ createdAt: -1 });

    if (!posts || posts.length === 0) {
      return res.status(404).json({
        success: false,
        message: "Post not found",
        posts,
      });
    }

    const post_results = {
      success: true,
      message: "All post details fetched",
      posts,
      pagination: {
        page: pageNum,
        pageSize: pageSizeNum,
        totalCount,
        totalPages: Math.ceil(totalCount / pageSizeNum),
      },
    };

    // save in redis cache
    await req.redisClient.setex(cache_key, 300, JSON.stringify(post_results));

    return res.status(200).json({
      post_results,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Error getting post",
      error: error.message,
    });
  }
};
