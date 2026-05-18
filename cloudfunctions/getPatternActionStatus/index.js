const cloud = require("wx-server-sdk");
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV });
const db = cloud.database();
const _ = db.command;

async function countByPatternIds(collectionName, patternIds) {
  const tasks = patternIds.map((patternId) => {
    return db
      .collection(collectionName)
      .where({ patternId })
      .count()
      .then((res) => [patternId, res.total || 0]);
  });

  const entries = await Promise.all(tasks);
  const map = {};

  entries.forEach(([patternId, count]) => {
    map[patternId] = count;
  });

  return map;
}

exports.main = async (event) => {
  const { userId, patternIds = [] } = event;

  const ids = [...new Set(patternIds.filter(Boolean))];

  if (!ids.length) {
    return {
      success: true,
      favoriteIds: [],
      likeIds: [],
      favoriteCountMap: {},
      likeCountMap: {},
    };
  }

  const favoriteCountMap = await countByPatternIds("favorites", ids);
  const likeCountMap = await countByPatternIds("likes", ids);

  let favoriteIds = [];
  let likeIds = [];

  if (userId) {
    const favRes = await db
      .collection("favorites")
      .where({
        userId,
        patternId: _.in(ids),
      })
      .get();

    const likeRes = await db
      .collection("likes")
      .where({
        userId,
        patternId: _.in(ids),
      })
      .get();

    favoriteIds = (favRes.data || []).map((item) => item.patternId);
    likeIds = (likeRes.data || []).map((item) => item.patternId);
  }

  return {
    success: true,
    favoriteIds,
    likeIds,
    favoriteCountMap,
    likeCountMap,
  };
};