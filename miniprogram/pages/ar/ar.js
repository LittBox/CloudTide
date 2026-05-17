const { arCards } = require("../../utils/data");

Page({
  data: {
    cards: arCards,
  },
  onLoad() {
    this.loadCards();
  },
  loadCards() {
    const app = getApp();
    if (!app.globalData.env) {
      return;
    }
    const localQrMap = new Map(
      arCards.map((item) => [item.ethnic, item.qrImage])
    );
    wx.cloud
      .callFunction({
        name: "getPatterns",
        data: {},
      })
      .then((res) => {
        const data = res.result?.data || [];
        const map = new Map();
        data.forEach((item) => {
          if (!item.ethnic) {
            return;
          }
          if (map.has(item.ethnic)) {
            return;
          }
          map.set(item.ethnic, {
            ethnic: item.ethnic,
            qrImage: localQrMap.get(item.ethnic) || "",
            patternImage: item.imageUrl || "",
          });
        });
        const cards = Array.from(map.values()).filter(
          (item) => item.qrImage || item.patternImage
        );
        if (cards.length) {
          this.setData({
            cards,
          });
        }
      })
      .catch(() => {
        // Keep local assets on failure.
      });
  },
  onPreview(e) {
    const url = e.detail.url;
  
    if (!url) return;
  
    wx.previewImage({
      current: url,
      urls: [url],
    });
  },
});
