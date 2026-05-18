const cloud = require("wx-server-sdk");

cloud.init({
  env: cloud.DYNAMIC_CURRENT_ENV
});

const db = cloud.database();

async function getAll(collectionName, orderField = "", orderType = "asc") {
  const MAX_LIMIT = 100;

  const countRes = await db.collection(collectionName).count();
  const total = countRes.total || 0;
  const batchTimes = Math.ceil(total / MAX_LIMIT);

  const tasks = [];

  for (let i = 0; i < batchTimes; i++) {
    let query = db
      .collection(collectionName)
      .skip(i * MAX_LIMIT)
      .limit(MAX_LIMIT);

    if (orderField) {
      query = query.orderBy(orderField, orderType);
    }

    tasks.push(query.get());
  }

  const res = await Promise.all(tasks);

  return res.reduce((list, item) => {
    return list.concat(item.data || []);
  }, []);
}

async function getTempUrlMap(fileIDs) {
  const cleanFileIDs = [...new Set(fileIDs)].filter((fileID) => {
    return typeof fileID === "string" && fileID.startsWith("cloud://");
  });

  const urlMap = {};
  const batchSize = 45;

  for (let i = 0; i < cleanFileIDs.length; i += batchSize) {
    const fileList = cleanFileIDs.slice(i, i + batchSize);

    const res = await cloud.getTempFileURL({
      fileList
    });

    (res.fileList || []).forEach((item) => {
      urlMap[item.fileID] = item.tempFileURL;
    });
  }

  return urlMap;
}

exports.main = async () => {
  const groups = await getAll("ethnic_groups", "sort", "asc");
  const patterns = await getAll("patterns");

  const groupMap = {};
  groups.forEach((group) => {
    groupMap[group.name] = group;
  });

  const bestPatternMap = {};

  patterns.forEach((item) => {
    const ethnicName = item.ethnic_name || item.ethnic || "";
    if (!ethnicName) return;

    const likes = Number(item.likes || 0);
    const favorites = Number(item.favorites || 0);
    const score = likes + favorites;

    const current = bestPatternMap[ethnicName];

    if (!current) {
      bestPatternMap[ethnicName] = {
        ...item,
        score
      };
      return;
    }

    const currentLikes = Number(current.likes || 0);
    const currentFavorites = Number(current.favorites || 0);
    const currentScore = currentLikes + currentFavorites;

    if (
      score > currentScore ||
      (score === currentScore && likes > currentLikes) ||
      (score === currentScore && likes === currentLikes && favorites > currentFavorites)
    ) {
      bestPatternMap[ethnicName] = {
        ...item,
        score
      };
    }
  });

  const recommendList = groups
    .map((group) => {
      const pattern = bestPatternMap[group.name];

      if (!pattern) return null;

      const thumb = pattern.thumb || "";
      const fileName = thumb.split("/").pop() || "";
      const displayId = fileName.split(".")[0] || pattern.name || "传统纹样";

      return {
        id: pattern._id,
        patternId: pattern._id,
        name: pattern.name || displayId,
        displayId,
        ethnicName: group.name,
        intro: group.intro || "",
        addr: group.addr || "",
        sort: group.sort || 0,
        thumb,
        imageUrl: thumb,
        likes: Number(pattern.likes || 0),
        favorites: Number(pattern.favorites || 0),
        score: Number(pattern.likes || 0) + Number(pattern.favorites || 0)
      };
    })
    .filter(Boolean);

  const urlMap = await getTempUrlMap(recommendList.map((item) => item.thumb));

  const finalList = recommendList.map((item) => ({
    ...item,
    imageUrl: urlMap[item.thumb] || item.thumb
  }));

  return {
    code: 200,
    data: finalList
  };
};