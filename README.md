## CloudTide 云开发接入

### 1. 配置云开发环境

在 [miniprogram/app.js](miniprogram/app.js) 中填入 `env` 环境 ID。

### 2. 创建云数据库集合

- `patterns`
- `categories`
- `favorites`

建议在 `favorites` 上创建组合索引：`openid + patternId`。

### 3. 上传云函数

云函数目录在 [cloudfunctions](cloudfunctions)。需要上传：

- `getPatterns`
- `addFavorite`
- `getUserInfo`

上传时选择“上传并部署-云端安装依赖”。

### 4. 本地数据与云数据切换

- 未配置云环境时：页面使用 [miniprogram/utils/data.js](miniprogram/utils/data.js) 的本地数据。
- 配置云环境后：首页与集萃页自动调用云函数，用户页从云数据库读取收藏。

## 数据导入脚本

在本地生成可导入的 JSON 数据：

```bash
node scripts/seedPatterns.js
```

输出文件：

- scripts/out/categories.json
- scripts/out/patterns.json

在微信云开发控制台中导入对应集合即可。
