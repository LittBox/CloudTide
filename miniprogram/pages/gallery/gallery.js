const { categories, patterns, peopleIntro } = require("../../utils/data");

const FAVORITES_KEY = "favorites";

Page({
  data: {
    categories,
    currentCategory: categories[0].name,
    currentIntro: peopleIntro[categories[0].name] || "",
    patterns: [],
    filteredPatterns: [],
  },

  onLoad() {
    this.loadPatterns();
  },

  onShow() {
    this.applyFavorites();
  },

  loadPatterns() {
    const app = getApp();

    if (app.globalData.env) {
      wx.cloud
        .callFunction({
          name: "getPatterns",
          data: {},
        })
        .then((res) => {
          const data = (res.result?.data || []).map((item) => ({
            ...item,
            id: item.id || item._id,
          }));

          this.setData({
            patterns: data,
          });

          this.refreshList();
        })
        .catch(() => {
          this.setData({
            patterns,
          });

          this.refreshList();
        });

      return;
    }

    this.setData({
      patterns,
    });

    this.refreshList();
  },

  onCategoryChange(e) {
    const name = e.detail.name;

    this.setData({
      currentCategory: name,
      currentIntro: peopleIntro[name] || "",
    });

    this.refreshList();
  },

  refreshList() {
    const favorites = this.getFavorites();

    const filtered = this.data.patterns
      .filter((item) => item.ethnic === this.data.currentCategory)
      .map((item) => ({
        ...item,
        displayId: this.buildDisplayId(item),
        isFavorited: favorites.includes(item.id),
      }));

    this.setData({
      filteredPatterns: filtered,
    });
  },

  onFavorite(e) {
    const id = e.currentTarget.dataset.id;

    if (!id) {
      return;
    }

    const favorites = this.getFavorites();

    if (favorites.includes(id)) {
      wx.showToast({
        title: "已收藏",
        icon: "none",
      });
      return;
    }

    const app = getApp();

    if (app.globalData.env) {
      wx.cloud
        .callFunction({
          name: "addFavorite",
          data: {
            patternId: id,
          },
        })
        .then((res) => {
          if (res.result?.code === 0) {
            this.persistFavorite(id);
            return;
          }

          if (res.result?.code === 2) {
            wx.showToast({
              title: "已收藏",
              icon: "none",
            });
            return;
          }

          wx.showToast({
            title: "收藏失败",
            icon: "none",
          });
        })
        .catch(() => {
          wx.showToast({
            title: "收藏失败",
            icon: "none",
          });
        });

      return;
    }

    this.persistFavorite(id);
  },

  persistFavorite(id) {
    const favorites = this.getFavorites();
    const next = [...favorites, id];

    wx.setStorageSync(FAVORITES_KEY, next);

    const updated = this.data.patterns.map((item) => {
      if (item.id !== id) {
        return item;
      }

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

  onPreview(e) {
    const url = e.currentTarget.dataset.url;

    if (!url) {
      return;
    }

    wx.previewImage({
      urls: [url],
      current: url,
    });
  },

  applyFavorites() {
    if (!this.data.patterns.length) {
      return;
    }

    this.refreshList();
  },

  getFavorites() {
    return wx.getStorageSync(FAVORITES_KEY) || [];
  },

  buildDisplayId(item) {
    const url = item.imageUrl || "";
    const file = url.split("/").pop() || "";

    const nameMatch = file.match(/^([^\s(]+)\s*\(/);
    const indexMatch = file.match(/\((\d+)\)/);

    const baseName = nameMatch ? nameMatch[1] : "pattern";
    const index = indexMatch ? indexMatch[1] : "1";

    return `${baseName} (${index})`;
  },
});