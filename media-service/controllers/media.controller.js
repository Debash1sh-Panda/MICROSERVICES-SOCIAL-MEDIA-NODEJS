const { uploadMediaToCloudinary } = require("../configs/cloudinary.config");
const mediaModels = require("../models/media.models");

exports.uploadMedia = async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: "Please add file.",
      });
    }

    const { originalname, mimetype } = req.file;
    const userId = req.user.id;

    const result = await uploadMediaToCloudinary(req.file);

    const createMedia = await mediaModels.create({
      publicId: result.public_id,
      originalName: originalname,
      mimeType: mimetype,
      url: result.secure_url,
      userId,
    });

    return res.status(201).json({
      success: true,
      message: "Media Created Successfully",
      media_details: createMedia,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "ISE",
      error: error.message,
    });
  }
};

exports.getMedia = async (req, res) => {
  try {
    const { page = 1, pageSize = 10 } = req.query;

    const pageNum = parseInt(page);
    const pageSizeNum = parseInt(pageSize);
    const skip = (pageNum - 1) * pageSizeNum;

    const totalcount = await mediaModels.countDocuments();

    const all_media = await mediaModels
      .find()
      .skip(skip)
      .limit(pageSizeNum)
      .sort({ createdAt: -1 });

    if (!all_media) {
      return res.status(400).json({
        success: false,
        message: "Media not found",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Media Fetched Successfully",
      media_details: all_media,
      pagination: {
        page: pageNum,
        pageSize: pageSizeNum,
        totalcount: totalcount,
        totalPages: Math.ceil(pageSizeNum / totalcount),
      },
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "ISE",
      error: error,
    });
  }
};

exports.getMediaByPubId = async (req, res) => {
  try {
    const media = await mediaModels.findOne({
      publicId: req.params.publicid,
    });

    if (!media) {
      return res.status(400).json({
        success: false,
        message: "Media not found",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Media Fetched Successfully",
      media_details: media,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "ISE",
      error: error,
    });
  }
};

exports.deleteMediaByPubId = async (req, res) => {
  try {
    const media = await mediaModels.findOneAndDelete({
      publicId: req.params.publicid,
    });

    if (!media) {
      return res.status(400).json({
        success: false,
        message: "Media not found",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Media Deleted Successfully",
      media_details: media,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "ISE",
      error: error,
    });
  }
};
