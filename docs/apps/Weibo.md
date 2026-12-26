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

## WB-003

**应用内信息流漏检 `items[].data`，且评论区、详情页与发现页广告未覆盖** · 2026-12-26

- 适用规则为 [应用内广告插件「微博」](../../lite/InApp-Ads.lpx)，修补版本为 `2026-12-26 21:20`。
- 验证状态为抓包 `159` 离线回放与正则校验通过，iPhone 真机画面待复测。[离线验证记录](../../lite/verification.json)

### 抓包证据

| 样本与请求编号 | 观察结果 |
| --- | --- |
| `159` · `121896_149311`、`121905_149324`、`121906_149326` | 开屏版 `bootrealtime`、`bootpreload`、`wbpullad` 均已命中重写（`0B -> 2B`、`25692B -> 403B`、`14221B -> 40B`）。 |
| `159` · `121910_149378` | `POST api.weibo.cn/2/statuses/container_timeline_hot` 已命中旧规则，但输出与原响应完全一致（`148550B -> 148550B`）。原因是广告条（`毛铺草本酒`）位于 `items[].data` 中，旧 JQ 仅检查顶层和 `.mblog`、漏检 `.data`。 |
| `159` · `121910_149395` | `POST api.weibo.cn/2/statuses/container_detail_comment` 未被覆盖，含 3 条评论区穿插广告（`追剧不打烊bot`、`毛铺草本酒`、`东方战争艺术沙盘`），均带 `commentAdType: 1`、`data.adType: "广告"` 与 `data.blog.is_ad: 1`。 |
| `159` · `121910_149396` | `POST api.weibo.cn/2/statuses/container_detail` 未被覆盖，`pageHeader.data.items[4]` 为 `category: "wboxcard"`、`card_type: 236`、`data.is_ad_card: 1` 的「来源京东」横幅广告。 |
| `159` · `121910_149461` | `POST api.weibo.cn/2/search/finder` 未被覆盖，包含四类发现页广告：顶部 `card_type: 266` / `readtimetype: "super_ad_window_square"` / `promotion.ad: "ad"` 百事视频广告；热搜 `card_type: 17` 中 2 条带 `promotion` 与 `ads_hotword` 的商业热搜（`比亚迪第3000座闪充高速站`、`峡谷巅峰之夜`）；`header.insert_data` 中 6 枚图片位于 `/ads/` 且带 `adid=bigday_1877` 的「微博年度报告」图标；频道首屏 `items[2]` 的 `追剧不打烊bot` 广告。 |
| `159` · `121910_149509` | `POST api.weibo.cn/2/search/container_timeline` 未被覆盖，含 2 条信息流广告（`甜剧漫游录`、`东方战争艺术沙盘`）。 |
| `159` · `121936_*`、`121926_*` | 上述评论区与发现页视频广告触发了 14 次 `ad.us.sinaimg.cn` 视频分片下载及多笔 `vs.biz.weibo.com` 曝光上报；清除源头 JSON 广告条目即可同步阻断对应素材下载与上报。 |

### 规则取舍

1. 修复既有信息流 JQ，补充 `.data`、`.status` 与 `group.items` 广告判定，并将 `search/container_timeline` 与 `profile/container_timeline` 纳入同一规则；回放 `container_timeline_hot`（`7 -> 6`）与 `search/container_timeline`（`14 -> 12`），普通博文零误删。
2. 新增 `statuses/container_detail_comment`（兼顾旧路径 `comments/build_comments`）JQ，仅按 `commentAdType` / `adType` / `blog` 广告标志移除穿插广告（`25 -> 22`），保留全部 22 条正常评论及楼中楼。
3. 新增 `statuses/container_detail` JQ，仅在 `pageHeader.data.items` 移除 `is_ad_card == 1` 或明确广告卡片（`5 -> 4`），保留正文、「大家都在搜」与分享栏。
4. 新增 `search/finder` JQ，移除顶部视频广告（`4 -> 3`）、商业热搜（`12 -> 10`）、含 `/ads/` 或 `adid=` 的 `header.insert_data` 以及频道信息流广告（`7 -> 6`）。
5. 全部规则均复用既有 `api.weibo.cn` 静态 MitM 与 `app_Weibo` 开关，零新增 MitM 主机、零 JS 脚本；「大家都在搜」、底部关注浮条、「微博智搜」AI 评论等非广告 UI 元素暂按精简版口径保留。

### 真机复查

1. 在 Loon 更新「应用内广告」插件，确认详情页版本为 `2026-12-26 21:20` 或更新版本，且「微博」开关处于开启状态。
2. 重新进入微博首页推荐流、发现页与帖子详情/评论区，核对广告横幅、商业热搜、评论穿插广告与发现页视频广告是否消失，且正常微博、热搜与评论加载正常。
