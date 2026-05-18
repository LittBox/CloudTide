// cloudfunctions/getUserFavorites/index.js
const cloud = require('wx-server-sdk')
cloud.init()
const db = cloud.database()

exports.main = async (event) => {
  const { userId } = event
  const res = await db.collection('favorites').where({ userId }).get()
  return { patternIds: res.data.map(item => item.patternId) }
}