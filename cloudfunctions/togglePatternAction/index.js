const cloud = require("wx-server-sdk");
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV });
const db = cloud.database();

exports.main = async (event) => {
  const { type, userId, patternId } = event;

  if (!userId || !patternId) {
    return {
      success: false,
      message: "缺少 userId 或 patternId",
    };
  }

  const tableMap = {
    favorite: "favorites",
    like: "likes",
  };

  const countFieldMap = {
    favorite: "favorites",
    like: "likes",
  };

  const tableName = tableMap[type];
  const countField = countFieldMap[type];

  if (!tableName) {
    return {
      success: false,
      message: "type 只能是 favorite 或 like",
    };
  }

  const col = db.collection(tableName);

  const existRes = await col
    .where({
      userId,
      patternId,
    })
    .limit(1)
    .get();

  let active = false;

  if (existRes.data && existRes.data.length) {
    await col.doc(existRes.data[0]._id).remove();
    active = false;
  } else {
    await col.add({
      data: {
        userId,
        patternId,
        createdAt: db.serverDate(),
      },
    });
    active = true;
  }

  const countRes = await col
    .where({
      patternId,
    })
    .count();

  const count = countRes.total || 0;

  try {
    await db.collection("patterns").doc(patternId).update({
      data: {
        [countField]: count,
      },
    });
  } catch (err) {
    console.error("同步 patterns 计数字段失败", err);
  }

  return {
    success: true,
    type,
    active,
    count,
  };
};