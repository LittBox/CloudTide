const { patterns } = require("../../utils/data");

const FAVORITES_KEY = "favorites";

Page({
  data: {
    userName: "测试用户1",
    favorites: [],
    openid: "",
  },
  onShow() {
    this.loadUser();
  },
  loadUser() {
    const app = getApp();
    if (!app.globalData.env) {
      this.loadFavoritesLocal();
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
        this.loadFavoritesCloud(openid);
      })
      .catch(() => {
        this.loadFavoritesLocal();
      });
  },
  loadFavoritesLocal() {
    const favoriteIds = wx.getStorageSync(FAVORITES_KEY) || [];
    const items = patterns.filter((item) => favoriteIds.includes(item.id));
    this.setData({
      favorites: items,
    });
  },
  loadFavoritesCloud(openid) {
    if (!openid) {
      this.setData({
        favorites: [],
      });
      return;
    }
    const db = wx.cloud.database();
    db.collection("favorites")
      .where({ openid })
      .get()
      .then((res) => {
        const ids = (res.data || []).map((item) => item.patternId);
        if (!ids.length) {
          this.setData({
            favorites: [],
          });
          return;
        }
        const command = db.command;
        db.collection("patterns")
          .where({ _id: command.in(ids) })
          .get()
          .then((patternRes) => {
            const items = (patternRes.data || []).map((item) => ({
              ...item,
              id: item._id,
            }));
            if (items.length) {
              this.setData({
                favorites: items,
              });
              return;
            }
            this.loadFavoritesCloudById(db, ids);
          })
          .catch(() => {
            this.loadFavoritesLocal();
          });
      })
      .catch(() => {
        this.loadFavoritesLocal();
      });
  },
  loadFavoritesCloudById(db, ids) {
    const command = db.command;
    db.collection("patterns")
      .where({ id: command.in(ids) })
      .get()
      .then((patternRes) => {
        const items = (patternRes.data || []).map((item) => ({
          ...item,
          id: item.id || item._id,
        }));
        this.setData({
          favorites: items,
        });
      })
      .catch(() => {
        this.loadFavoritesLocal();
      });
  },
  onPreview(e) {
    const url = e.detail.url;
    if (!url) {
      return;
    }
    wx.previewImage({
      urls: [url],
    });
  },
});
