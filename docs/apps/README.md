# 各应用说明与维护记录

## 当前排查归档

| 编号 | 文档 | 内容 |
| --- | --- | --- |
| `WB-001` | [微博开屏广告排查与维护记录](Weibo.md#wb-001) | 开屏广告列表、图片素材拦截和真机复查 |
| `WB-002` | [微博开屏广告排查与维护记录](Weibo.md#wb-002) | 实时开屏接口拦截与预加载超时/热启动间隔收紧 |

## 旧版说明

这里收录整理前分散在各应用目录中的说明文件，保留原始内容，用于追溯规则来源和本地维护过程。

| 文件 | 内容 |
| --- | --- |
| [loon-zhihu.md](loon-zhihu.md) | 21 个早期插件的保留清单与逐项维护记录，信息最全 |
| [Amap.md](Amap.md) | 高德地图 |
| [Bilibili.md](Bilibili.md) | 哔哩哔哩，含完整版/保守版/极简版三个变体的说明 |
| [Cainiao.md](Cainiao.md) | 菜鸟 |
| [Dewu.md](Dewu.md) | 得物 |
| [Didi.md](Didi.md) | 滴滴 |
| [Douban.md](Douban.md) | 豆瓣 |
| [JD-Takeout.md](JD-Takeout.md) | 京东外卖 |
| [Pinduoduo.md](Pinduoduo.md) | 拼多多 |
| [WeChat-MiniPrograms.md](WeChat-MiniPrograms.md) | 微信小程序 |

阅读时注意：

- 这些文档描述的是当时各自目录里的本地文件，例如 `Bilibili-Ads-Full.lpx`、`Cainiao-Daily-Task-v2.lpx`。这些中间版本已按整理要求移除，最终生效的是 `plugins/` 下的 27 个插件，对应关系见 [../AUDIT.md](../AUDIT.md)。
- 文中 `http://192.168.3.35:[端口]/...` 一类地址是当时手机与 Mac 同一 Wi-Fi 下的临时托管地址，已失效。现在统一通过 GitHub Pages 导入，地址见仓库根目录 README。
- 文档里的“待实机验证”表示作者当时的验证状态，未随后续改动更新。
