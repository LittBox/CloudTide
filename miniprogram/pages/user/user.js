// pages/user/user.js


Page({
  data: {
    loggedIn: false,
    userId: "",
    userName: "",
    // login/register form
    showLogin: true,
    loginUsername: "",
    loginPassword: "",
    regUsername: "",
    regPassword: "",
    // data after login
    favorites: [],
    likes: []
  },

  onShow() {
    this.checkLoginStatus();
  },

  checkLoginStatus() {
    const userId = wx.getStorageSync("userId");
    const userName = wx.getStorageSync("userName");
    if (userId && userName) {
      this.setData({ loggedIn: true, userId, userName });
      this.loadUserFavoritesAndLikes();
    } else {
      this.setData({ loggedIn: false, favorites: [], likes: [] });
    }
  },

  // ---------------------------------- 登录注册 UI 切换
  toggleMode() {
    this.setData({ showLogin: !this.data.showLogin });
  },

  onLoginInput(e) {
    const { field } = e.currentTarget.dataset;
    this.setData({ [field]: e.detail.value });
  },

  async doLogin() {
    const { loginUsername, loginPassword } = this.data;
    if (!loginUsername || !loginPassword) {
      wx.showToast({ title: "请输入用户名和密码", icon: "none" });
      return;
    }
    wx.showLoading({ title: "登录中" });
    try {
      const res = await wx.cloud.callFunction({
        name: "login",
        data: { username: loginUsername, password: loginPassword }
      });
      if (res.result.code === 200) {
        wx.setStorageSync("userId", res.result.userId);
        wx.setStorageSync("userName", res.result.username);
        this.setData({
          loggedIn: true,
          userId: res.result.userId,
          userName: res.result.username,
          loginUsername: "",
          loginPassword: ""
        });
        this.loadUserFavoritesAndLikes();
        wx.hideLoading();
      } else {
        wx.hideLoading();
        wx.showToast({ title: res.result.msg, icon: "none" });
      }
    } catch (err) {
      wx.hideLoading();
      wx.showToast({ title: "登录失败", icon: "none" });
    }
  },

  async doRegister() {
    const { regUsername, regPassword } = this.data;
    if (!regUsername || !regPassword) {
      wx.showToast({ title: "请输入用户名和密码", icon: "none" });
      return;
    }
    wx.showLoading({ title: "注册中" });
    try {
      const res = await wx.cloud.callFunction({
        name: "register",
        data: { username: regUsername, password: regPassword }
      });
      if (res.result.code === 200) {
        // 自动登录
        wx.setStorageSync("userId", res.result.userId);
        wx.setStorageSync("userName", res.result.username);
        this.setData({
          loggedIn: true,
          userId: res.result.userId,
          userName: res.result.username,
          regUsername: "",
          regPassword: ""
        });
        this.loadUserFavoritesAndLikes();
        wx.hideLoading();
      } else {
        wx.hideLoading();
        wx.showToast({ title: res.result.msg, icon: "none" });
      }
    } catch (err) {
      wx.hideLoading();
      console.error("注册失败真实错误：", err);
      wx.showToast({ title: "注册失败", icon: "none" });
    }
  },

  logout() {
    wx.removeStorageSync("userId");
    wx.removeStorageSync("userName");
    this.setData({
      loggedIn: false,
      userId: "",
      userName: "",
      favorites: [],
      likes: []
    });
  },

  // ---------------------------------- 加载收藏和点赞（从云数据库）
  async loadUserFavoritesAndLikes() {
    const { userId } = this.data;
  
    if (!userId) return;
  
    wx.showLoading({ title: "加载中" });
  
    try {
      const res = await wx.cloud.callFunction({
        name: "getUserActionPatterns",
        data: { userId }
      });
  
      const result = res.result || {};
  
      if (result.code !== 200) {
        wx.showToast({
          title: result.msg || "加载失败",
          icon: "none"
        });
        return;
      }
  
      this.setData({
        favorites: result.favorites || [],
        likes: result.likes || []
      });
    } catch (err) {
      console.error("加载用户点赞收藏失败：", err);
  
      wx.showToast({
        title: "加载失败",
        icon: "none"
      });
    } finally {
      wx.hideLoading();
    }
  },

  // 预览图片（保留原有功能）
  onPreview(e) {
    const url = e.detail.url;
    if (!url) return;
    wx.previewImage({ urls: [url], current: url });
  }
});