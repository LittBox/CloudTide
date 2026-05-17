const cloud = require("wx-server-sdk");

cloud.init({
  env: cloud.DYNAMIC_CURRENT_ENV,
});

const db = cloud.database();
const _ = db.command;

exports.main = async (event) => {
  const { OPENID } = cloud.getWXContext();
  const openid = event?.openid || OPENID;
  const patternId = event?.patternId;

  if (!patternId) {
    return {
      code: 1,
      message: "patternId is required",
    };
  }

  try {
    const exists = await db
      .collection("favorites")
      .where({
        openid,
        patternId,
      })
      .get();

    if (exists.data && exists.data.length) {
      return {
        code: 2,
        message: "已收藏",
      };
    }

    await db.collection("favorites").add({
      data: {
        openid,
        patternId,
        createdAt: new Date(),
      },
    });

    try {
      await db.collection("patterns").doc(patternId).update({
        data: {
          favorites: _.inc(1),
        },
      });
    } catch (error) {
      await db
        .collection("patterns")
        .where({
          id: patternId,
        })
        .update({
          data: {
            favorites: _.inc(1),
          },
        });
    }

    return {
      code: 0,
      message: "收藏成功",
    };
  } catch (error) {
    return {
      code: 1,
      message: error.message || "addFavorite failed",
    };
  }
};
