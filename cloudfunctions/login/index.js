// cloudfunctions/login/index.js
const cloud = require('wx-server-sdk')
cloud.init()
const db = cloud.database()

exports.main = async (event) => {
  const { username, password } = event
  const res = await db.collection('users').where({ username, password }).get()
  if (res.data.length === 0) return { code: 401, msg: '用户名或密码错误' }
  const user = res.data[0]
  return {
    code: 200,
    userId: user._id,
    username: user.username
  }
}