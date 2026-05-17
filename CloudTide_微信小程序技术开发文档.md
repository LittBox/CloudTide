# CloudTide 微信小程序技术开发文档

## 1. 项目概述

项目名称：**CloudTide / 云纹潮生**
项目类型：**民族纹样展示型微信小程序**
开发模式：**微信小程序原生开发 + 微信云开发**
核心页面：**首页、AR体验页、集萃页、用户中心页**

本项目定位为轻量文化展示型小程序，主要用于展示民族纹样、AR二维码入口、民族分类纹样列表和用户收藏内容。

项目第一版不做复杂后台、支付、商品售卖、AI生成和多角色权限，优先完成展示、分类、收藏和用户中心功能。

---

## 2. 技术栈

| 模块     | 技术                     |
| -------- | ------------------------ |
| 前端框架 | 微信小程序原生框架       |
| 页面结构 | WXML                     |
| 页面样式 | WXSS                     |
| 页面逻辑 | JavaScript               |
| 页面配置 | JSON                     |
| 数据库   | 微信云数据库             |
| 文件存储 | 本地 assets / 微信云存储 |
| 云函数   | Node.js                  |
| 代码管理 | Git / GitHub / Gitee     |
| 开发工具 | 微信开发者工具           |

---

## 3. 项目目录结构

```text
CloudTide/
├── app.js
├── app.json
├── app.wxss
├── project.config.json
│
├── pages/
│   ├── home/
│   │   ├── home.wxml
│   │   ├── home.wxss
│   │   ├── home.js
│   │   └── home.json
│   │
│   ├── ar/
│   │   ├── ar.wxml
│   │   ├── ar.wxss
│   │   ├── ar.js
│   │   └── ar.json
│   │
│   ├── gallery/
│   │   ├── gallery.wxml
│   │   ├── gallery.wxss
│   │   ├── gallery.js
│   │   └── gallery.json
│   │
│   └── user/
│       ├── user.wxml
│       ├── user.wxss
│       ├── user.js
│       └── user.json
│
├── components/
│   ├── nav-bar/
│   ├── tab-bar/
│   ├── pattern-card/
│   ├── category-menu/
│   └── qr-card/
│
├── assets/
│   ├── images/
│   │   ├── logo.png
│   │   ├── peacock.png
│   │   ├── ar_patterns/
│   │   └── qrcodes/
│   └── icons/
│
├── utils/
│   ├── request.js
│   ├── cloud.js
│   └── common.js
│
├── styles/
│   ├── variables.wxss
│   └── common.wxss
│
└── cloudfunctions/
    ├── getPatterns/
    ├── addFavorite/
    └── getUserInfo/
```

---

## 4. 页面功能需求

## 4.1 首页 home

### 页面目标

展示项目介绍、主视觉图、推荐纹样。

### 页面内容

- 顶部标题：云纹潮生
- 项目 logo / peacock
- 项目简介
- 推荐纹样卡片
- 底部 Tab 导航

### 功能需求

- 展示项目基础介绍。
- 展示推荐纹样。
- 点击推荐纹样可进入纹样放大图。
- 页面风格保持文化展示感，避免复杂操作。


### 数据来源

- `assets/images/logo.png`
- `assets/images/peacock.png`
- 云数据库 `patterns` 集合中 `isRecommend = true` 的数据。
  - 默认推荐每个民族序号为第一个的纹样图片
  - 每个民族推荐一张纹样图，民族的介绍在`assets/people_intro.json`文件下
  - 后期接入用户数据后，根据点赞数来进行推荐


---

## 4.2 AR体验页 ar

### 页面目标

展示不同民族纹样对应的 AR 二维码。

### 页面内容

- 页面说明文字
- 民族名称
- 二维码图片
- 对应纹样预览图

### 功能需求

- 按民族展示 AR 二维码卡片。
- 每张卡片包含民族名称、二维码、纹样图。
- 点击二维码或纹样图片可预览大图。

### 数据来源

- 本地二维码资源：`assets/images/qrcodes/`
- 或云数据库中 `patterns.arQrCode` 字段。

---

## 4.3 集萃页 gallery

### 页面目标

展示民族纹样库，支持民族分类浏览和收藏。

### 页面内容

- 民族分类菜单
- 当前民族名称
- 纹样列表
- 纹样图片
- 纹样名称 / ID
- 获赞数
- 收藏数
- 收藏按钮

### 页面资源
页面图片资源在`assets/people_patterns`路径下

### 功能需求

- 默认展示全部纹样或默认民族分类。
- 点击民族分类后切换右侧纹样列表。
- 点击收藏按钮，将纹样加入用户收藏。
- 收藏后更新收藏状态。
- 点击纹样图片可查看大图查看。

---

## 4.4 用户中心页 user

### 页面目标

展示用户信息和用户收藏纹样。

### 页面内容

- 用户头像
- 用户名
- 收藏纹样列表
- 点赞纹样区域

### 功能需求

- 获取用户 `openid`。
- 展示默认用户名或授权后的用户信息。
- 查询 `favorites` 集合。
- 根据收藏记录展示对应纹样。
- 点击收藏纹样可预览或跳转详情。

---

## 5. 组件设计

## 5.1 nav-bar 顶部标题栏

### 用途

统一展示页面标题。

### 属性

| 属性  | 类型   | 说明     |
| ----- | ------ | -------- |
| title | String | 页面标题 |

### 使用页面

- home
- ar
- gallery
- user

---

## 5.2 pattern-card 纹样卡片

### 用途

展示单个纹样内容。

### 展示字段

- 纹样图片
- 纹样名称
- 民族名称
- 简介
- 获赞数
- 收藏数
- 收藏按钮

---

## 5.3 category-menu 民族分类菜单

### 用途

用于集萃页左侧民族分类切换。

### 示例分类

- 白族
- 侗族
- 布依族
- 德昂族

---

## 5.4 qr-card AR二维码卡片

### 用途

用于 AR 页面展示二维码与纹样图。

### 展示字段

- 民族名称
- AR 二维码
- 纹样预览图

---

## 6. 云数据库设计

## 6.1 patterns 纹样集合

```js
{
  _id: "pattern_001",
  name: "白族蓝纹样",
  ethnic: "白族",
  imageUrl: "/assets/images/patterns/baizu-001.png",
  intro: "该纹样以蓝白色为主，体现白族传统装饰审美。",
  likes: 10,
  favorites: 20,
  isRecommend: true,
  arQrCode: "/assets/images/qrcodes/baizu.png",
  createdAt: "2026-05-16"
}
```

### 字段说明

| 字段            | 类型          | 说明               |
| --------------- | ------------- | ------------------ |
| `_id`         | String        | 纹样唯一 ID        |
| `name`        | String        | 纹样名称           |
| `ethnic`      | String        | 所属民族           |
| `imageUrl`    | String        | 纹样图片路径       |
| `intro`       | String        | 纹样简介           |
| `likes`       | Number        | 获赞数             |
| `favorites`   | Number        | 收藏数             |
| `isRecommend` | Boolean       | 是否首页推荐       |
| `arQrCode`    | String        | 对应 AR 二维码路径 |
| `createdAt`   | String / Date | 创建时间           |

---

## 6.2 categories 民族分类集合

```js
{
  _id: "cat_001",
  name: "白族",
  sort: 1,
  coverImage: "/assets/images/patterns/baizu-cover.png"
}
```

### 字段说明

| 字段           | 类型   | 说明        |
| -------------- | ------ | ----------- |
| `_id`        | String | 分类唯一 ID |
| `name`       | String | 民族名称    |
| `sort`       | Number | 排序        |
| `coverImage` | String | 分类封面图  |

---

## 6.3 favorites 用户收藏集合

```js
{
  _id: "fav_001",
  openid: "用户openid",
  patternId: "pattern_001",
  createdAt: "2026-05-16"
}
```

### 字段说明

| 字段          | 类型          | 说明            |
| ------------- | ------------- | --------------- |
| `_id`       | String        | 收藏记录唯一 ID |
| `openid`    | String        | 用户 openid     |
| `patternId` | String        | 被收藏纹样 ID   |
| `createdAt` | String / Date | 收藏时间        |

---

## 7. 云函数设计

## 7.1 getPatterns

### 功能

获取纹样列表。

### 输入参数

```js
{
  ethnic: "白族",
  isRecommend: true
}
```

### 输出结果

```js
{
  code: 0,
  data: [
    {
      _id: "pattern_001",
      name: "白族蓝纹样",
      ethnic: "白族",
      imageUrl: "...",
      intro: "...",
      likes: 10,
      favorites: 20
    }
  ]
}
```

### 业务说明

- 首页调用时传入 `isRecommend: true`。
- 集萃页调用时可传入 `ethnic`。
- 不传参数时默认返回全部纹样。

---

## 7.2 addFavorite

### 功能

添加用户收藏。

### 输入参数

```js
{
  openid: "用户openid",
  patternId: "pattern_001"
}
```

### 输出结果

```js
{
  code: 0,
  message: "收藏成功"
}
```

### 业务说明

- 收藏前需要检查是否已经收藏。
- 如果已经收藏，可返回“已收藏”。
- 收藏成功后同步更新 `patterns.favorites` 数量。

---

## 7.3 getUserInfo

### 功能

获取用户 `openid` 和基础信息。

### 输出结果

```js
{
  code: 0,
  openid: "用户openid"
}
```

---

## 8. 页面数据流

## 8.1 首页数据流

```text
进入首页
↓
调用 getPatterns 云函数
↓
筛选推荐纹样
↓
渲染推荐纹样卡片
```

---

## 8.2 集萃页数据流

```text
进入集萃页
↓
读取 categories 民族分类
↓
读取 patterns 纹样数据
↓
点击民族分类
↓
根据 ethnic 字段筛选纹样
↓
渲染纹样列表
```

---

## 8.3 收藏数据流

```text
用户点击收藏
↓
获取用户 openid
↓
调用 addFavorite 云函数
↓
写入 favorites 集合
↓
更新当前纹样收藏状态
↓
用户页展示收藏结果
```

---

## 8.4 用户页数据流

```text
进入用户页
↓
获取 openid
↓
查询 favorites 集合
↓
根据 patternId 查询 patterns
↓
展示收藏纹样
```

---

## 9. app.json 页面配置示例

```json
{
  "pages": [
    "pages/home/home",
    "pages/ar/ar",
    "pages/gallery/gallery",
    "pages/user/user"
  ],
  "window": {
    "navigationBarTitleText": "云纹潮生",
    "navigationBarBackgroundColor": "#761F2A",
    "navigationBarTextStyle": "white",
    "backgroundColor": "#fcf5e2"
  },
  "tabBar": {
    "color": "#333333",
    "selectedColor": "#761F2A",
    "backgroundColor": "#ffffff",
    "list": [
      {
        "pagePath": "pages/home/home",
        "text": "首页"
      },
      {
        "pagePath": "pages/ar/ar",
        "text": "AR"
      },
      {
        "pagePath": "pages/gallery/gallery",
        "text": "集萃"
      },
      {
        "pagePath": "pages/user/user",
        "text": "用户"
      }
    ]
  }
}
```

---

## 10. 视觉规范

## 10.1 配色

| 用途       | 色值        |
| ---------- | ----------- |
| 主背景色   | `#fcf5e2` |
| 主强调色   | `#7a1f2b` |
| 辅助强调色 | `#b1231c` |
| 正文主色   | `#2b2b2b` |
| 辅助文字   | `#666666` |
| 卡片背景   | `#ffffff` |
| 边框颜色   | `#eadfcb` |

---

## 10.2 风格要求

- 保持中国文化展示感。
- 页面要有留白和呼吸感。
- 避免厚重黑色按钮。
- 避免强压迫感色块。
- 卡片使用轻阴影和圆角。
- 移动端避免横向滚动。
- 按钮优先使用轻量描边、图标按钮或文字按钮。
- 页面层级主要依靠留白、字号、卡片、轻阴影和颜色对比实现，不依赖粗边框。

---

## 11. 开发阶段规划

## 第一阶段：基础页面搭建

- 创建 CloudTide 小程序项目。
- 配置 AppID。
- 配置 `app.json` 四个 Tab 页面。
- 完成 `home / ar / gallery / user` 静态页面。
- 整理 `assets` 图片资源。
- 完成 `app.wxss` 全局样式。

---

## 第二阶段：组件拆分

- 封装 `nav-bar`。
- 封装 `pattern-card`。
- 封装 `category-menu`。
- 封装 `qr-card`。
- 页面中复用组件，减少重复代码。

---

## 第三阶段：云开发接入

- 开通微信云开发。
- 创建 `patterns` 集合。
- 创建 `categories` 集合。
- 创建 `favorites` 集合。
- 编写 `getPatterns` 云函数。
- 编写 `addFavorite` 云函数。
- 编写 `getUserInfo` 云函数。

---

## 第四阶段：交互完善

- 首页推荐纹样加载。
- 集萃页分类切换。
- 收藏功能。
- 用户页收藏列表。
- 图片预览功能。
- 空状态提示。
- 加载状态提示。

---

## 第五阶段：测试与发布

- 微信开发者工具模拟器测试。
- 真机预览测试。
- 检查不同屏幕尺寸适配。
- 上传体验版。
- 提交审核。
- 正式发布。

---

## 12. MVP 最小可行版本

第一版只做：

- 首页：项目介绍 + 推荐纹样。
- AR页：二维码 + 纹样图。
- 集萃页：民族分类 + 纹样列表 + 收藏按钮。
- 用户页：用户信息 + 收藏纹样。

暂时不做：

- 后台管理。
- 复杂搜索。
- 在线上传。
- AI 生成。
- 商品售卖。
- 支付。
- 多角色权限。

这些能力可以作为第二阶段扩展，而不是第一版一次性完成。

---

## 13. 开发注意事项

- AppID 只负责绑定微信小程序身份，不负责代码同步。
- 团队协作仍然使用 Git 仓库。
- 图片资源初期可以放在 `assets`，后期数量多时再迁移到云存储。
- 页面先跑通，再做组件抽离。
- 云开发适合当前轻量展示需求。
- 不要一开始设计过重的后台系统。
- 样式调整不要破坏 JS 事件绑定。
- 按钮、卡片、分类菜单要保持统一视觉风格。
- 所有页面都需要适配手机窄屏。
- 图片路径、云数据库字段名和组件属性名要保持一致。
- 云函数命名要语义清楚，避免随意命名。
- 数据库集合字段要尽量稳定，避免频繁改字段影响页面渲染。

---

## 14. 验收清单

- [ ] 首页能正常展示项目介绍和推荐纹样。
- [ ] AR 页面能展示二维码和对应纹样图。
- [ ] 集萃页能按民族分类切换。
- [ ] 收藏按钮能正常写入 `favorites` 集合。
- [ ] 用户页能读取并展示收藏纹样。
- [ ] 底部 Tab 能正常切换。
- [ ] 图片能正常加载。
- [ ] 页面不存在横向滚动。
- [ ] 按钮样式轻量统一。
- [ ] 云函数能正常调用。
- [ ] Git 仓库能正常提交和同步。
- [ ] 真机预览无明显排版错位。
- [ ] 数据库权限配置正确。
- [ ] 云开发环境 ID 配置正确。

---

## 15. 后续二期扩展方向

二期可考虑加入：

- 纹样详情页。
- 纹样搜索功能。
- 点赞功能。
- 后台管理页。
- 图片上传。
- AI 纹样生成。
- 用户生成内容展示。
- 纹样商品化展示。
- 简单数据统计。

---

## 16. 项目总结

CloudTide 第一版应定位为：

> 一个轻量、清晰、具有民族文化展示气质的微信小程序。

开发重点不是复杂系统，而是：

- 页面结构清楚。
- 组件拆分合理。
- 数据表设计简单。
- 云开发接入稳定。
- 视觉风格统一。
- 收藏功能可用。
