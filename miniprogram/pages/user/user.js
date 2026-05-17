const { patterns } = require("../../utils/data");

const FAVORITES_KEY = "favorites";
const LIKES_KEY = "likes";

Page({
  data: {
    userName: "测试用户1",
    favorites: [],
    likes: [],
    openid: "",
  },

  onShow() {
    this.loadUser();
  },

  loadUser() {
    const app = getApp();

    if (!app.globalData.env) {
      this.loadLocalData();
      return;
    }

    wx.cloud
      .callFunction({
        name: "getUserInfo",
      })
      .then((res) => {
        const openid = res.result?.openid || "";

        this.setData({
          openid,
          userName: openid ? `用户${openid.slice(-6)}` : "测试用户1",
        });

        this.loadFavoritesLocal();
        this.loadLikesLocal();
      })
      .catch(() => {
        this.loadLocalData();
      });
  },

  loadLocalData() {
    this.loadFavoritesLocal();
    this.loadLikesLocal();
  },

  loadFavoritesLocal() {
    const favoriteIds = wx.getStorageSync(FAVORITES_KEY) || [];
    const items = patterns.filter((item) => favoriteIds.includes(item.id));

    this.setData({
      favorites: items,
    });
  },

  loadLikesLocal() {
    const likeIds = wx.getStorageSync(LIKES_KEY) || [];
    const items = patterns.filter((item) => likeIds.includes(item.id));

    this.setData({
      likes: items,
    });
  },

  onPreview(e) {
    const url = e.detail.url;

    if (!url) return;

    wx.previewImage({
      urls: [url],
      current: url,
    });
  },
});