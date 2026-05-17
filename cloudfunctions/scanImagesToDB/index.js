const cloud = require("wx-server-sdk");

cloud.init({
  env: cloud.DYNAMIC_CURRENT_ENV,
});

const db = cloud.database();

function getEthnicNameFromFileID(fileID) {
  const parts = fileID.split("/").filter(Boolean);
  return decodeURIComponent(parts[parts.length - 2] || "");
}

exports.main = async (event, context) => {
  try {
    const { fileID, md5 } = event;

    if (!fileID) {
      return {
        success: false,
        msg: "缺少 fileID",
      };
    }

    const ethnic_name = getEthnicNameFromFileID(fileID);

    if (!ethnic_name || ethnic_name === "patterns") {
      return {
        success: false,
        msg: "无法从 fileID 上一级目录识别民族名称",
        fileID,
      };
    }

    if (md5) {
      const existRes = await db
        .collection("patterns")
        .where({
          md5,
        })
        .limit(1)
        .get();
    
      if (existRes.data.length > 0) {
        return {
          success: true,
          duplicated: true,
          msg: "图片已存在，跳过写入",
          id: existRes.data[0]._id,
          fileID,
          md5,
        };
      }
    }

    const res = await db.collection("patterns").add({
      data: {
        name: `${ethnic_name}传统纹样`,
        ethnic_name,
        thumb: fileID,
        images: [fileID],
        md5: md5 || "",

        ethnic_id: "",
        meaning: "",
        history: "",
        craft: "",
        usage: "",
        ar_model_id: "",

        likes: 0,
        favorites: 0,

        create_time: db.serverDate(),
        update_time: db.serverDate(),
      },
    });

    return {
      success: true,
      duplicated: false,
      msg: "创建成功",
      id: res._id,
      ethnic_name,
      fileID,
      md5,
    };
  } catch (e) {
    return {
      success: false,
      msg: "创建失败",
      err: e.toString(),
    };
  }
};