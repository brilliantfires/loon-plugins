# 微博开屏广告排查与维护记录

本页记录日常使用的 Loon 精简开屏插件。后续微博开屏问题在本页按 `WB-002`、`WB-003` 递增追加，保留已有记录编号，便于在提交和排查记录中引用。

## WB-001

**开屏预加载和缓存列表仍下发素材** · 2026-12-02

- 适用规则为 [精简开屏插件「微博」](../../lite/Splash-Only.lpx)，首次修补版本为 `2026-12-02 15:57`。[修补提交 `74511be`](https://github.com/brilliantfires/loon-plugins/commit/74511be9103e69130decc11e7f393dfa9b4a3658)
- 验证状态为抓包回放通过，iPhone 上的规则命中和开屏画面待复查。[离线验证记录](../../lite/verification.json)

### 抓包证据

| 样本与请求编号 | 观察结果 |
| --- | --- |
| `139` · `360267` | `sdkclick.biz.weibo.com/click` 有一笔广告点击上报。广告 ID 和创意 ID 可在 `140` 的预加载列表中找到。这笔请求用于关联广告链路。 |
| `140` · `360285` | `POST bootpreload.uve.weibo.com/v2/ad/preload` 返回 10 条广告，素材 URL 位于 `ads` 的广告条目内。 |
| `140` · `360289` | `POST wbapp.uve.weibo.com/wbapplua/wbpullad.lua` 返回 16 条 `cached_ad.ads` 缓存广告，另有 `cached_ad.delete_days` 等配置。 |
| `140` · `360303`、`360314`、`360315` | 三笔 `kadmimage.biz.weibo.com/ad/pic/` 请求均返回 HTTP 200 和有效 WebP，三张图的路径都能逐一对应 `360285` 的广告素材。 |

旧规则能匹配两个接口，回放时会把投放日期改到未来、把展示时长改为 0，但仍保留全部 26 条广告及其素材地址。抓包确认图片成功下载。Loon 是否执行了旧复写，以及 `140` 这三张图中是否有一张实际展示，需要结合真机日志和开屏画面判断。

### 规则取舍

1. 对 `bootpreload.uve.weibo.com/v[12]/ad/preload` 的 JSON 响应清空 `ads`，保留返回码和预加载配置。对 `wbapp.uve.weibo.com/wbapplua/wbpullad.lua` 及旧路径 `/preload/get_ad` 清空 `cached_ad.ads`，保留缓存配置。只处理类型为数组的目标字段。回放分别从 10、16 条清到 0，两份响应的其他字段保持一致。
2. 在请求阶段对 `https://kadmimage.biz.weibo.com/ad/pic/` 下的广告图片返回 `reject(404)`，覆盖仍尝试发出的素材请求。按主机和路径前缀匹配，三个已确认的素材 URL 均命中。普通微博图片、头像与视频请求未命中。
3. 三条复写都由精简开屏插件的「微博」开关控制。素材主机在 `[MitM]` 静态名单里，关闭「微博」可以停用复写。若排查需要排除该插件引入的 TLS 解密，停用整个插件，并检查主配置或其他插件是否也声明了这个主机。

### 真机复查与后续更新

1. 在 Loon 更新「开屏广告」插件，核对详情中的版本为 `2026-12-02 15:57` 或更新版本，并确认「微博」开关开启。
2. 先开始抓包，再从后台结束微博，重新打开并等启动画面结束。记录是否出现广告，以及 App、Loon 和插件版本。偶发场景可另抓一份后台切回的对照样本。
3. 检查 Loon 的复写命中记录。两个接口有请求时，核对交给客户端的 `ads`、`cached_ad.ads` 是否为空。抓包若只导出了上游原始响应，结合命中记录判断。素材请求消失，或出现时命中 `reject(404)`，都是预期结果。
4. 若两个列表仍有内容或素材仍返回 200，核对插件版本、开关、MitM 和实际请求路径。若两条已知链路已被拦截但仍出现广告，记录开屏画面及时间，区分可能的本地缓存和新投放入口。发现新素材时，先按 URL 对照广告列表里的条目，再决定是否扩展规则。
5. 修改相关规则时，用新旧抓包复核广告列表、其他配置及普通请求，随后同步插件版本、规则清单、验证记录和校验和。在本页下一条记录写明规则差异、提交和真机结论。[仓库维护指南](../../AGENTS.md)

## WB-002

**实时开屏接口内嵌图片绕过预加载与素材拦截** · 2026-12-10

- 适用规则为 [精简开屏插件「微博」](../../lite/Splash-Only.lpx)，修补版本为 `2026-12-10 15:52`。
- 验证状态为抓包回放与正则校验通过，iPhone 真机开屏画面待复测。[离线验证记录](../../lite/verification.json)

### 抓包证据

| 样本与请求编号 | 观察结果 |
| --- | --- |
| `142` · `507792_696078` | `wbapp.uve.weibo.com/wbapplua/wbpullad.lua` 已命中 `WB-001` 重写，交给客户端的 `cached_ad.ads` 为 `[]`。 |
| `142` · `507812_696129` | `bootpreload.uve.weibo.com/v2/ad/preload` 已命中 `WB-001` 重写，原 7 条 `ads` 已清空为 `[]`；但响应仍保留 `background_interval: 30`、`last_ad_show_interval: 1800`、`realtime_api_timeout: 1000`、`realtime_video_stall_time: 300` 与 `realtime_stop_conf.api_timeout: 1000`。 |
| `142` · `507780_696060` | 冷启动最早发出的 `POST bootrealtime.uve.weibo.com/v3/ad/realtime` 未被覆盖，返回 `multipart/form-data`（约 150 KB），包含内嵌 148 KB JPEG 开屏图（`res_multipart_key_0`）与广告 JSON（`adid=150169693`、`creative_id=100174741`、`display_duration=5`）。因素材随响应内嵌，未再发起 `kadmimage.biz.weibo.com/ad/pic/` 下载。 |
| `142` · `507802_696103`、`507803_696104`、`507823_696154` | 依次上报 `sdkmonitor.biz.weibo.com/expose-monitor?...&api=realtime&adid=150169693&creative_id=100174741`、`sdkaction.biz.weibo.com/action-pro`（`sub_ad_type: "splash"`）与 `sdkclick.biz.weibo.com/click`（`adurl: "auto_close"`、`display_duration: 5398`），确认该实时开屏完整展示后自动关闭。 |
| `142` · `507818_696141`、`507811_696128`、`507831_*` | `kadmimage.biz.weibo.com/<hash>/<hash>.png`（请求头 `moduleid: feed`）、`vs.biz.weibo.com` 曝光与 `ad.us.sinaimg.cn/o0/...mp4` 均可追溯到 `container_timeline_hot` 响应，属于信息流广告，不纳入开屏版。 |

### 规则取舍

1. 新增请求阶段规则：对 `https://bootrealtime.uve.weibo.com/v\d+/ad/realtime(?:\?|$)` 返回 `reject_dict(200)`，并将 `bootrealtime.uve.weibo.com` 加入静态 `[MitM]`。该接口为实时开屏专用且响应为 `multipart/form-data`，直接阻断请求可避免等待 150 KB 响应或触发解析。
2. 优化 `bootpreload.uve.weibo.com/v\d+/ad/preload(?:\?|$)` 响应重写：放宽版本号匹配、补齐 `try ... catch $original` 兜底，并在清空 `.ads=[]` 时按字段类型将 `background_interval` / `last_ad_show_interval` 设为 `31536000`，将 `realtime_api_timeout` / `realtime_video_stall_time` / `realtime_stop_conf.api_timeout` 设为 `0`，其余配置字段保持不变。
3. 维持 `kadmimage.biz.weibo.com/ad/pic/` 路径前缀不变，不扩大到信息流图片路径。

### 真机复查

1. 在 Loon 更新「开屏广告」插件，确认详情页版本为 `2026-12-10 15:52` 或更新版本，且「微博」开关开启。
2. 先开启抓包，再从后台结束微博并冷启动，确认 `bootrealtime.uve.weibo.com/v3/ad/realtime` 命中 `reject_dict(200)` 且不再出现实时开屏广告。
