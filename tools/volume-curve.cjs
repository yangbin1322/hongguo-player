// 用法：node tools/volume-curve.cjs 原版exe 输出目录
const fs = require('node:fs')
const path = require('node:path')
const crypto = require('node:crypto')
const assert = require('node:assert/strict')
const [source, directory] = process.argv.slice(2)
const data = fs.readFileSync(source)
assert.equal(crypto.createHash('sha256').update(data).digest('hex'),
  '2565ebf5520e75c24ff4a615d56ce4ff764cf45ecb1c6cf9aca22b7c500ef987',
  '仅支持 Windows x64 v1.2.36 原版')

// 只在播放器与媒体元素的边界映射，设置、快捷键和音量条仍使用原始比例。
// 保持内嵌脚本字节数不变，避免改变可执行文件的资源偏移。
const before = '{key:"volume",get:function(){return this.media?this.media.volume:0},set:function(n){n===1/0||!this.media||(this.media.volume=n)}}'
const after = '{key:"volume",get(){return this.media?Math.sqrt(this.media.volume):0},set(n){n===1/0||!this.media||(this.media.volume=n*n)}}'
const pos = data.indexOf(before)
assert(pos >= 0 && pos === data.lastIndexOf(before))
assert(after.length <= before.length)
data.write(after.padEnd(before.length), pos, 'ascii')

// 从修改后的字节读取实际访问器，检查每一档及反向读数。
const descriptor = Function('return ' + data.toString('ascii', pos, pos + before.length))()
const player = Object.defineProperty({}, descriptor.key, descriptor)
player.volume = 0.5
assert.equal(player.volume, 0)
player.media = {}
let previous = -1
for (let step = 0; step <= 1000; step++) {
  const value = step / 1000
  player.volume = value
  assert(player.media.volume > previous)
  assert(Math.abs(player.media.volume - step * step / 1e6) < 1e-12)
  assert(Math.abs(player.volume - value) < 1e-12)
  previous = player.media.volume
}
player.volume = Infinity
assert.equal(player.media.volume, 1)
fs.mkdirSync(directory, {recursive: true})
fs.writeFileSync(path.join(directory, '短剧播放器-听感曲线-v1.2.36-portable.exe'), data, {flag: 'wx'})
