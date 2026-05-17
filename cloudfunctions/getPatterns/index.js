const cloud = require("wx-server-sdk");

cloud.init({
  env: cloud.DYNAMIC_CURRENT_ENV,
});

const db = cloud.database();

exports.main = async (event) => {
  const { ethnic, isRecommend } = event || {};
  const query = {};

  if (ethnic) {
    query.ethnic = ethnic;
  }
  if (typeof isRecommend === "boolean") {
    query.isRecommend = isRecommend;
  }

  try {
    const res = await db.collection("patterns").where(query).get();
    const data = (res.data || []).map((item) => ({
      ...item,
      id: item._id,
    }));

    return {
      code: 0,
      data,
    };
  } catch (error) {
    return {
      code: 1,
      message: error.message || "getPatterns failed",
    };
  }
};
