const INTRO_TEXT =
  "本项目以云南少数民族传统纹样为核心，记录各民族纹样故事，并通过轻量化展示与AR体验，让文化在当代语境中持续生长。";

const CLOUD_ENV = "cloud1-d7gy8ph279ffbb76d";

Page({
  data: {
    introText: INTRO_TEXT,
    recommendList: [],
    loading: false
  },

  onLoad() {
    if (wx.cloud) {
      wx.cloud.init({
        env: CLOUD_ENV
      });
    }

    this.loadRecommend();
  },

  async loadRecommend() {
    this.setData({
      loading: true
    });

    wx.showLoading({
      title: "加载中"
    });

    try {
      const res = await wx.cloud.callFunction({
        name: "getEthnicRecommendations"
      });

      const result = res.result || {};

      if (result.code !== 200) {
        wx.showToast({
          title: "推荐加载失败",
          icon: "none"
        });
        return;
      }

      this.setData({
        recommendList: result.data || []
      });
    } catch (err) {
      console.error("加载推荐失败：", err);

      wx.showToast({
        title: "推荐加载失败",
        icon: "none"
      });
    } finally {
      wx.hideLoading();

      this.setData({
        loading: false
      });
    }
  },

  onPreview(e) {
    const url = e.currentTarget.dataset.url || e.detail.url;

    if (!url) return;

    wx.previewImage({
      urls: [url],
      current: url
    });
  }
});