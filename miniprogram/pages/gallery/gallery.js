const { peopleIntro } = require("../../utils/data");

const FAVORITES_KEY = "favorites";
const LIKES_KEY = "likes";

Page({
  data: {
    categories: [],
    currentCategory: "",
    currentIntro: "",
    patterns: [],
    filteredPatterns: [],
    pageIndex: 1,
    pageSize: 20,
    totalPages: 1,
  },
  async loadCategories() {
    try {
      const db = wx.cloud.database();
  
      const res = await db
        .collection("ethnic_groups")
        .orderBy("sort", "asc")
        .get();
  
      const categories = (res.data || []).map((item) => ({
        id: item._id,
        name: item.name,
        intro: item.intro || "",
        icon: item.icon || "",
        cover: item.cover || "",
      }));
  
      this.setData({
        categories,
        currentCategory: categories[0]?.name || "",
        currentIntro: categories[0]?.intro || "",
      });
    } catch (err) {
      console.error("读取民族列表失败", err);
  
      wx.showToast({
        title: "民族列表加载失败",
        icon: "none",
      });
    }
  },

  async onLoad() {
    wx.cloud.init({
      env: "cloud1-d7gy8ph279ffbb76d",
    });
  
    await this.loadCategories();
    await this.loadPatterns();
  
    this.hasLoaded = true;
  },
  
  onShow() {
    if (this.hasLoaded) {
      this.loadPatterns();
    }
  },

  async loadPatterns() {
    wx.showLoading({
      title: "加载中...",
    });
  
    try {
      const db = wx.cloud.database();
  
      const allData = [];
      const dbPageSize = 20;
      let page = 0;
  
      while (true) {
        const res = await db
          .collection("patterns")
          .skip(page * dbPageSize)
          .limit(dbPageSize)
          .get();
  
        allData.push(...(res.data || []));
  
        if (!res.data || res.data.length < dbPageSize) {
          break;
        }
  
        page++;
      }
  
      const rawList = allData;
  
      const fileIDs = rawList
        .map((item) => item.thumb)
        .filter((url) => url && url.startsWith("cloud://"));
  
      const tempFileList = await this.getTempFileURLs(fileIDs);
  
      const urlMap = {};
      tempFileList.forEach((item) => {
        urlMap[item.fileID] = item.tempFileURL;
      });
  
      const list = rawList.map((item) => {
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
          favorites: item.favorites || 0,
        };
      });
  
      this.setData({
        patterns: list,
      });
  
      this.refreshList();
    } catch (err) {
      console.error("读取数据库失败", err);
  
      wx.showToast({
        title: "加载失败",
        icon: "none",
      });
    } finally {
      wx.hideLoading();
    }
  },

  onCategoryChange(e) {
    const name = e.detail.name;
    const current = this.data.categories.find((item) => item.name === name);
  
    this.setData({
      currentCategory: name,
      currentIntro: current?.intro || "",
      pageIndex: 1,
    });
  
    this.refreshList();
  },

  onPrevPage() {
    if (this.data.pageIndex <= 1) return;
  
    this.setData({
      pageIndex: this.data.pageIndex - 1,
    });
  
    this.refreshList();
  },
  
  onNextPage() {
    if (this.data.pageIndex >= this.data.totalPages) return;
  
    this.setData({
      pageIndex: this.data.pageIndex + 1,
    });
  
    this.refreshList();
  },
  getFileMD5(filePath) {
    return new Promise((resolve, reject) => {
      wx.getFileSystemManager().getFileInfo({
        filePath,
        digestAlgorithm: "md5",
        success: (res) => {
          resolve(res.digest);
        },
        fail: reject,
      });
    });
  },
  async onBatchImport() {
    const ethnicName = this.data.currentCategory;
  
    wx.showLoading({
      title: "读取数据库...",
      mask: true,
    });
  
    try {
      const db = wx.cloud.database();
  
      const countRes = await db
        .collection("patterns")
        .where({
          ethnic_name: ethnicName,
        })
        .count();
  
      const existingCount = countRes.total || 0;
  
      wx.hideLoading();
  
      wx.showModal({
        title: "开始导入",
        content: `${ethnicName} 当前已有 ${existingCount} 条数据，新图片将从 ${
          existingCount + 1
        } 开始编号`,
        showCancel: true,
  
        success: (modalRes) => {
          if (!modalRes.confirm) {
            return;
          }
  
          wx.chooseMedia({
            count: 20,
            mediaType: ["image"],
            sourceType: ["album"],
  
            success: async (res) => {
              wx.showLoading({
                title: "上传中...",
                mask: true,
              });
  
              let successCount = 0;
              let duplicateCount = 0;
              let failCount = 0;
  
              try {
                for (let i = 0; i < res.tempFiles.length; i++) {
                  try {
                    const file = res.tempFiles[i];
                    const tempFilePath = file.tempFilePath;
  
                    const md5 = await this.getFileMD5(tempFilePath);
  
                    const duplicateRes = await wx.cloud.callFunction({
                      name: "checkPatternDuplicate",
                      data: {
                        md5,
                      },
                    });
  
                    if (duplicateRes.result?.duplicated) {
                      duplicateCount++;
                      console.log("重复图片，跳过上传：", md5);
                      continue;
                    }
  
                    const ext = tempFilePath.split(".").pop() || "jpg";
  
                    const currentIndex = existingCount + successCount + 1;
  
                    const fileName = `${ethnicName}-${String(currentIndex).padStart(
                      3,
                      "0"
                    )}.${ext}`;
  
                    const uploadRes = await wx.cloud.uploadFile({
                      cloudPath: `patterns/${ethnicName}/${fileName}`,
                      filePath: tempFilePath,
                    });
  
                    const callRes = await wx.cloud.callFunction({
                      name: "scanImagesToDB",
                      data: {
                        fileID: uploadRes.fileID,
                        md5,
                      },
                    });
  
                    if (callRes.result?.duplicated) {
                      duplicateCount++;
                      console.log("数据库重复，已跳过：", md5);
                      continue;
                    }
  
                    if (callRes.result?.success) {
                      successCount++;
                    } else {
                      failCount++;
                      console.error("写入数据库失败：", callRes.result);
                    }
                  } catch (err) {
                    console.error("单张导入失败：", err);
                    failCount++;
                  }
                }
              } finally {
                wx.hideLoading();
              }
  
              wx.showModal({
                title: "导入完成",
                content: `新增 ${successCount} 张，重复 ${duplicateCount} 张，失败 ${failCount} 张`,
                showCancel: false,
  
                success: () => {
                  this.loadPatterns();
                },
              });
            },
          });
        },
      });
    } catch (err) {
      wx.hideLoading();
  
      console.error(err);
  
      wx.showToast({
        title: "读取数据库失败",
        icon: "none",
      });
    }
  },

  async getTempFileURLs(fileIDs = []) {
    const batchSize = 45; // 不用 50，留一点安全余量
    const result = [];
  
    const cleanFileIDs = [...new Set(fileIDs)].filter((fileID) => {
      return typeof fileID === "string" && fileID.startsWith("cloud://");
    });
  
    for (let i = 0; i < cleanFileIDs.length; i += batchSize) {
      const fileList = cleanFileIDs.slice(i, i + batchSize);
  
      console.log("本次转换临时链接数量：", fileList.length);
  
      const res = await wx.cloud.getTempFileURL({
        fileList,
      });
  
      result.push(...(res.fileList || []));
    }
  
    return result;
  },

  refreshList() {
    const favorites = this.getFavorites();
    const likes = this.getLikes();
  
    const allFiltered = this.data.patterns
      .filter((item) => item.ethnic === this.data.currentCategory)
      .map((item) => ({
        ...item,
        isFavorited: favorites.includes(item.id),
        isLiked: likes.includes(item.id),
      }));
  
    const totalPages = Math.max(
      Math.ceil(allFiltered.length / this.data.pageSize),
      1
    );
  
    const pageIndex = Math.min(this.data.pageIndex, totalPages);
    const start = (pageIndex - 1) * this.data.pageSize;
    const end = start + this.data.pageSize;
  
    this.setData({
      pageIndex,
      totalPages,
      filteredPatterns: allFiltered.slice(start, end),
    });
  },

  onFavorite(e) {
    const id = e.currentTarget.dataset.id;
    if (!id) return;

    const favorites = this.getFavorites();
    const isFavorited = favorites.includes(id);

    if (isFavorited) {
      this.cancelFavorite(id);
      return;
    }

    this.persistFavorite(id);
  },

  persistFavorite(id) {
    const favorites = this.getFavorites();
    const next = [...favorites, id];

    wx.setStorageSync(FAVORITES_KEY, next);

    const updated = this.data.patterns.map((item) => {
      if (item.id !== id) return item;

      return {
        ...item,
        favorites: (item.favorites || 0) + 1,
      };
    });

    this.setData({
      patterns: updated,
    });

    this.refreshList();

    wx.showToast({
      title: "收藏成功",
      icon: "success",
    });
  },

  cancelFavorite(id) {
    const favorites = this.getFavorites();
    const next = favorites.filter((itemId) => itemId !== id);

    wx.setStorageSync(FAVORITES_KEY, next);

    const updated = this.data.patterns.map((item) => {
      if (item.id !== id) return item;

      return {
        ...item,
        favorites: Math.max((item.favorites || 0) - 1, 0),
      };
    });

    this.setData({
      patterns: updated,
    });

    this.refreshList();

    wx.showToast({
      title: "已取消收藏",
      icon: "none",
    });
  },

  onLike(e) {
    const id = e.currentTarget.dataset.id;
    if (!id) return;

    const likes = this.getLikes();
    const isLiked = likes.includes(id);

    if (isLiked) {
      this.cancelLike(id);
      return;
    }

    this.persistLike(id);
  },

  persistLike(id) {
    const likes = this.getLikes();
    const next = [...likes, id];

    wx.setStorageSync(LIKES_KEY, next);

    const updated = this.data.patterns.map((item) => {
      if (item.id !== id) return item;

      return {
        ...item,
        likes: (item.likes || 0) + 1,
      };
    });

    this.setData({
      patterns: updated,
    });

    this.refreshList();
  },

  cancelLike(id) {
    const likes = this.getLikes();
    const next = likes.filter((itemId) => itemId !== id);

    wx.setStorageSync(LIKES_KEY, next);

    const updated = this.data.patterns.map((item) => {
      if (item.id !== id) return item;

      return {
        ...item,
        likes: Math.max((item.likes || 0) - 1, 0),
      };
    });

    this.setData({
      patterns: updated,
    });

    this.refreshList();
  },

  onPreview(e) {
    const url = e.currentTarget.dataset.url;
    if (!url) return;
  
    wx.previewImage({
      urls: [url],
      current: url,
    });
  },

  applyStatus() {
    if (!this.data.patterns.length) return;
    this.refreshList();
  },

  getFavorites() {
    return wx.getStorageSync(FAVORITES_KEY) || [];
  },

  getLikes() {
    return wx.getStorageSync(LIKES_KEY) || [];
  },
 
});