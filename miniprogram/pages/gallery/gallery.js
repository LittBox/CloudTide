const { categories, patterns, peopleIntro } = require("../../utils/data");

const FAVORITES_KEY = "favorites";
const LIKES_KEY = "likes";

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
    this.applyStatus();
  },

  // 加载纹样数据
  loadPatterns() {
    this.setData({
      patterns: patterns,
    });

    this.refreshList();
  },

  // 切换分类
  onCategoryChange(e) {
    const name = e.detail.name;

    this.setData({
      currentCategory: name,
      currentIntro: peopleIntro[name] || "",
    });

    this.refreshList();
  },

  // 刷新列表
  refreshList() {
    const favorites = this.getFavorites();
    const likes = this.getLikes();

    const filtered = this.data.patterns
      .filter((item) => item.ethnic === this.data.currentCategory)
      .map((item) => ({
        ...item,
        displayId: this.buildDisplayId(item),
        isFavorited: favorites.includes(item.id),
        isLiked: likes.includes(item.id),
      }));

    this.setData({
      filteredPatterns: filtered,
    });
  },

  // =========================
  // 收藏 / 取消收藏
  // =========================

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

  // 添加收藏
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

  // 取消收藏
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

  // =========================
  // 点赞 / 取消点赞
  // =========================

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

  // 添加点赞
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

  // 取消点赞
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

  // 图片预览
  onPreview(e) {
    const url = e.currentTarget.dataset.url;

    if (!url) return;

    wx.previewImage({
      urls: [url],
      current: url,
    });
  },

  // 页面显示同步状态
  applyStatus() {
    if (!this.data.patterns.length) return;

    this.refreshList();
  },

  // 获取收藏列表
  getFavorites() {
    return wx.getStorageSync(FAVORITES_KEY) || [];
  },

  // 获取点赞列表
  getLikes() {
    return wx.getStorageSync(LIKES_KEY) || [];
  },

  // 生成展示 ID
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