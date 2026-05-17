const cloud = require("wx-server-sdk");

cloud.init({
  env: cloud.DYNAMIC_CURRENT_ENV,
});

const db = cloud.database();

exports.main = async (event) => {
  try {
    const { md5 } = event;

    if (!md5) {
      return {
        success: false,
        msg: "缺少 md5",
      };
    }

    const res = await db
      .collection("patterns")
      .where({
        md5,
      })
      .limit(1)
      .get();

    if (res.data.length > 0) {
      return {
        success: true,
        duplicated: true,
        data: res.data[0],
      };
    }

    return {
      success: true,
      duplicated: false,
    };
  } catch (err) {
    return {
      success: false,
      msg: err.message || err.toString(),
    };
  }
};