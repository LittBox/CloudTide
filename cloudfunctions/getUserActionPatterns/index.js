const cloud = require("wx-server-sdk");
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV });

const db = cloud.database();
const _ = db.command;

async function getPatternListByAction(userId, actionCollectionName) {
  const actionRes = await db
    .collection(actionCollectionName)
    .where({ userId })
    .orderBy("createdAt", "desc")
    .limit(100)
    .get();

  const patternIds = (actionRes.data || [])
    .map(item => item.patternId)
    .filter(Boolean);

  if (!patternIds.length) return [];

  const patternRes = await db
    .collection("patterns")
    .where({
      _id: _.in(patternIds)
    })
    .limit(100)
    .get();

  const patternMap = {};
  (patternRes.data || []).forEach(item => {
    patternMap[item._id] = item;
  });

  const orderedPatterns = patternIds
    .map(id => patternMap[id])
    .filter(Boolean);

  const fileIDs = orderedPatterns
    .map(item => item.thumb)
    .filter(url => typeof url === "string" && url.startsWith("cloud://"));

  let urlMap = {};

  if (fileIDs.length) {
    const tempRes = await cloud.getTempFileURL({
      fileList: [...new Set(fileIDs)]
    });

    (tempRes.fileList || []).forEach(item => {
      urlMap[item.fileID] = item.tempFileURL;
    });
  }

  return orderedPatterns.map(item => {
    const thumb = item.thumb || "";
    const fileName = thumb.split("/").pop() || "";
    const displayId = fileName.split(".")[0] || item.name || "未知纹样";

    return {
      ...item,
      id: item._id,
      ethnic: item.ethnic_name,
      imageUrl: urlMap[thumb] || thumb,
      originFileID: thumb,
      displayId,
      likes: item.likes || 0,
      favorites: item.favorites || 0
    };
  });
}

exports.main = async (event) => {
  const { userId } = event;

  if (!userId) {
    return {
      code: 400,
      msg: "缺少 userId",
      favorites: [],
      likes: []
    };
  }

  const favorites = await getPatternListByAction(userId, "favorites");
  const likes = await getPatternListByAction(userId, "likes");

  return {
    code: 200,
    favorites,
    likes
  };
};