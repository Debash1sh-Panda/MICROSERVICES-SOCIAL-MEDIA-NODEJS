const searchModel = require("../models/search.model");

exports.searchPost = async (req, res) => {
  try {
    const { query } = req.query;

    const cache_key = `search:${req.user.id}`;
    const cache_search = await req.redisClient.get(cache_key);

    if (cache_search) {
      return res.json(JSON.parse(cache_search));
    }
    const results = await searchModel
      .find({ $text: { $search: query } }, { score: { $meta: "textScore" } })
      .sort({ score: { $meta: "textScore" } })
      .limit(10);

    await req.redisClient.setex(cache_key, 300, JSON.stringify(results));
    
    res.status(200).json({ success: true, data: results });
  } catch (error) {
    console.error("Search Post Error ❌", error);
    res.status(500).json({ success: false, message: "Internal Server Error" });
  }
};
