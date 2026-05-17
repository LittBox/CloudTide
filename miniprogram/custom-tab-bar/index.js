Component({
  data: {
    selected: 0,
    list: [
      {
        pagePath: "/pages/home/home",
        text: "首页",
        iconPath: "/assets/icons/tab/home-inactive.png",
        selectedIconPath: "/assets/icons/tab/home-active.png",
      },
      {
        pagePath: "/pages/ar/ar",
        text: "AR",
        iconPath: "/assets/icons/tab/scan-inactive.png",
        selectedIconPath: "/assets/icons/tab/scan-active.png",
      },
      {
        pagePath: "/pages/gallery/gallery",
        text: "集萃",
        iconPath: "/assets/icons/tab/app-inactive.png",
        selectedIconPath: "/assets/icons/tab/app-active.png",
      },
      {
        pagePath: "/pages/user/user",
        text: "用户",
        iconPath: "/assets/icons/tab/user-inactive.png",
        selectedIconPath: "/assets/icons/tab/user-active.png",
      },
    ],
  },
  attached() {
    this.updateSelected();
  },
  pageLifetimes: {
    show() {
      this.updateSelected();
    },
  },
  methods: {
    onSwitch(e) {
      const index = e.currentTarget.dataset.index;
      const item = this.data.list[index];
      if (!item) {
        return;
      }
      this.setData({
        selected: index,
      });
      wx.switchTab({
        url: item.pagePath,
      });
    },
    updateSelected() {
      const pages = getCurrentPages();
      const current = pages[pages.length - 1];
      if (!current) {
        return;
      }
      const route = `/${current.route}`;
      const index = this.data.list.findIndex(
        (item) => item.pagePath === route
      );
      if (index !== -1) {
        this.setData({
          selected: index,
        });
      }
    },
  },
});
