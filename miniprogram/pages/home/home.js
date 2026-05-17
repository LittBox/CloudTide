const { patterns } = require("../../utils/data");

const INTRO_TEXT =
  "本项目以云南少数民族传统纹样为核心，记录各民族纹样故事，并通过轻量化展示与AR体验，让文化在当代语境中持续生长。";

const CLOUD_ENV = "cloud1-d7gy8ph279ffbb76d";

Page({
  data: {
    introText: INTRO_TEXT,
    recommendList: [],
  },

  onLoad() {
    if (wx.cloud) {
      wx.cloud.init({
        env: CLOUD_ENV,
      });
    }

    this.loadRecommend();
  },

  loadRecommend() {
    if (wx.cloud) {
      wx.cloud
        .callFunction({
          name: "getPatterns",
          data: {
            isRecommend: true,
          },
        })
        .then((res) => {
          const data = (res.result?.data || []).map((item) => ({
            ...item,
            id: item.id || item._id,
          }));

          this.setData({
            recommendList: data,
          });
        })
        .catch((err) => {
          console.error("加载推荐失败，使用本地数据", err);

          this.setData({
            recommendList: patterns.filter((item) => item.isRecommend),
          });
        });

      return;
    }

    this.setData({
      recommendList: patterns.filter((item) => item.isRecommend),
    });
  },

  onPreview(e) {
    const url = e.detail.url;

    if (!url) {
      return;
    }

    wx.previewImage({
      urls: [url],
      current: url,
    });
  },
});