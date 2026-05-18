const { peopleIntro } = require("../../utils/data");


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
    userId: "",
    actionLoading: false,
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
  
    const userId = this.getCurrentUserId();
  
    this.setData({
      userId,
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
    const allFiltered = this.data.patterns
      .filter((item) => item.ethnic === this.data.currentCategory)
      .map((item) => ({
        ...item,
        isFavorited: !!item.isFavorited,
        isLiked: !!item.isLiked,
      }));
  
    const totalPages = Math.max(
      Math.ceil(allFiltered.length / this.data.pageSize),
      1
    );
  
    const pageIndex = Math.min(this.data.pageIndex, totalPages);
    const start = (pageIndex - 1) * this.data.pageSize;
    const end = start + this.data.pageSize;
    const currentPageList = allFiltered.slice(start, end);
  
    this.setData({
      pageIndex,
      totalPages,
      filteredPatterns: currentPageList,
    });
  
    this.loadCurrentPageActionStatus(currentPageList);
  },

  async loadCurrentPageActionStatus(list = []) {
    const patternIds = list.map((item) => item.id).filter(Boolean);
  
    if (!patternIds.length) return;
  
    try {
      const res = await wx.cloud.callFunction({
        name: "getPatternActionStatus",
        data: {
          userId: this.data.userId,
          patternIds,
        },
      });
  
      const result = res.result || {};
  
      if (!result.success) return;
  
      const favoriteIds = result.favoriteIds || [];
      const likeIds = result.likeIds || [];
      const favoriteCountMap = result.favoriteCountMap || {};
      const likeCountMap = result.likeCountMap || {};
  
      const updated = this.data.patterns.map((item) => {
        if (!patternIds.includes(item.id)) return item;
  
        return {
          ...item,
          isFavorited: favoriteIds.includes(item.id),
          isLiked: likeIds.includes(item.id),
          favorites:
            favoriteCountMap[item.id] !== undefined
              ? favoriteCountMap[item.id]
              : item.favorites || 0,
          likes:
            likeCountMap[item.id] !== undefined
              ? likeCountMap[item.id]
              : item.likes || 0,
        };
      });
  
      this.setData({
        patterns: updated,
      });
  
      const refreshedPageList = this.data.filteredPatterns.map((item) => {
        const latest = updated.find((p) => p.id === item.id);
        return latest || item;
      });
  
      this.setData({
        filteredPatterns: refreshedPageList,
      });
    } catch (err) {
      console.error("读取点赞收藏状态失败", err);
    }
  },
  
  getCurrentUserId() {
    const userId = wx.getStorageSync("userId");
  
    if (userId) return userId;
  
    const userInfo = wx.getStorageSync("userInfo") || wx.getStorageSync("user");
  
    return userInfo._id || "";
  },
  
  checkLogin() {
    const userId = this.data.userId || this.getCurrentUserId();
  
    if (!userId) {
      wx.showToast({
        title: "请先登录",
        icon: "none",
      });
  
      return "";
    }
  
    if (!this.data.userId) {
      this.setData({
        userId,
      });
    }
  
    return userId;
  },
  
  updateActionState(patternId, type, active, count) {
    const updated = this.data.patterns.map((item) => {
      if (item.id !== patternId) return item;
  
      if (type === "favorite") {
        return {
          ...item,
          isFavorited: active,
          favorites: count,
        };
      }
  
      return {
        ...item,
        isLiked: active,
        likes: count,
      };
    });
  
    const updatedPage = this.data.filteredPatterns.map((item) => {
      if (item.id !== patternId) return item;
  
      if (type === "favorite") {
        return {
          ...item,
          isFavorited: active,
          favorites: count,
        };
      }
  
      return {
        ...item,
        isLiked: active,
        likes: count,
      };
    });
  
    this.setData({
      patterns: updated,
      filteredPatterns: updatedPage,
    });
  },

  async onFavorite(e) {
    const patternId = e.currentTarget.dataset.id;
    if (!patternId) return;
  
    const userId = this.checkLogin();
    if (!userId) return;
  
    if (this.data.actionLoading) return;
  
    this.setData({
      actionLoading: true,
    });
  
    try {
      const res = await wx.cloud.callFunction({
        name: "togglePatternAction",
        data: {
          type: "favorite",
          userId,
          patternId,
        },
      });
  
      const result = res.result || {};
  
      if (!result.success) {
        wx.showToast({
          title: result.message || "操作失败",
          icon: "none",
        });
        return;
      }
  
      this.updateActionState(
        patternId,
        "favorite",
        result.active,
        result.count
      );
  
      wx.showToast({
        title: result.active ? "收藏成功" : "已取消收藏",
        icon: result.active ? "success" : "none",
      });
    } catch (err) {
      console.error("收藏操作失败", err);
  
      wx.showToast({
        title: "操作失败",
        icon: "none",
      });
    } finally {
      this.setData({
        actionLoading: false,
      });
    }
  },
  
  async onLike(e) {
    const patternId = e.currentTarget.dataset.id;
    if (!patternId) return;
  
    const userId = this.checkLogin();
    if (!userId) return;
  
    if (this.data.actionLoading) return;
  
    this.setData({
      actionLoading: true,
    });
  
    try {
      const res = await wx.cloud.callFunction({
        name: "togglePatternAction",
        data: {
          type: "like",
          userId,
          patternId,
        },
      });
  
      const result = res.result || {};
  
      if (!result.success) {
        wx.showToast({
          title: result.message || "操作失败",
          icon: "none",
        });
        return;
      }
  
      this.updateActionState(
        patternId,
        "like",
        result.active,
        result.count
      );
    } catch (err) {
      console.error("点赞操作失败", err);
  
      wx.showToast({
        title: "操作失败",
        icon: "none",
      });
    } finally {
      this.setData({
        actionLoading: false,
      });
    }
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