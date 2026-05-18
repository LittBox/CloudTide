// cloudfunctions/register/index.js
const cloud = require('wx-server-sdk')
cloud.init()
const db = cloud.database()

exports.main = async (event) => {
  const { username, password } = event
  // check existing
  const exist = await db.collection('users').where({ username }).get()
  if (exist.data.length > 0) return { code: 400, msg: '用户名已存在' }
  const res = await db.collection('users').add({ data: { username, password } })
  return {
    code: 200,
    userId: res._id,
    username
  }
}