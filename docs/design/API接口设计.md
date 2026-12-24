# “今天吃什么”API 接口设计

| 项目 | 内容 |
| --- | --- |
| 文档阶段 | 项目设计第四阶段：API 接口设计 |
| 文档版本 | V1.3 |
| 编制日期 | 2026-12-05 |
| 依据 | 《需求规格文档》V1.4、《功能模块梳理》V1.3、《整体架构设计》V1.3、《数据库设计》V1.1、《API 接口设计规范》（docs/rules/api-rules.md） |
| 范围 | 接口清单、路径与方法、参数与响应、统一响应与错误码、鉴权与校验规则；不含业务代码与实现 |
| 规模 | 用户端 30 个接口，管理端 47 个接口，共 77 个 |

---

## 1. 设计约定

### 1.1 基础路径与版本

| 端 | 前缀 | 示例 |
| --- | --- | --- |
| 用户端（抖音小程序） | `/api/v1` | `/api/v1/draw/order` |
| 管理端（PC） | `/api/v1/admin` | `/api/v1/admin/shops` |

- 版本号放在路径中，主版本升级时新增 `/api/v2`，旧版本保留一个迭代周期。
- 路径使用小写英文与连字符；资源用名词复数；动作型接口使用子资源或明确动作段（如 `/ban`、`/approve`、`/batch-status`）。
- 全部接口只接受 `application/json`（文件上传除外，见 3.9）。

### 1.2 鉴权

| 端 | 方式 | 令牌有效期 | 说明 |
| --- | --- | --- | --- |
| 用户端 | `Authorization: Bearer <user_token>` | 7 天 | 由抖音授权 code 换取；`token_version` 变更后旧令牌立即失效 |
| 管理端 | `Authorization: Bearer <admin_token>` | 2 小时 | 独立账号密码登录；角色写入令牌并由服务端复核 |

- 令牌不得出现在 URL 查询参数中。
- 每个接口标明“鉴权”；公开接口仅限授权登录、配置、区域、商城与教程浏览。
- 用户被封禁（`status=BANNED`）时，除 `GET /me` 外的写操作返回 403 / 10103。
- 管理端运营角色禁止访问用户管理、后台账号、日志（返回 403 / 10104）。

### 1.3 统一响应结构

成功：

```json
{
  "code": 0,
  "message": "ok",
  "data": {},
  "requestId": "7f3c1a9e2b4d4c1e"
}
```

失败：

```json
{
  "code": 10001,
  "message": "nickname 长度需在 1-12 个字符之间",
  "data": null,
  "requestId": "7f3c1a9e2b4d4c1e"
}
```

约定：

- `code=0` 表示业务成功；非 0 为稳定业务错误码，与 HTTP 状态码同时使用且语义一致。
- `message` 面向用户可读，不包含堆栈、SQL 或内部类名。
- `requestId` 服务端生成，用于日志排查；客户端可在反馈中携带。
- 分页数据统一放在 `data` 内，结构见 1.5。
- 创建成功返回 HTTP 201，其余成功返回 200；删除成功返回 200 且 `data` 为 `{ "deleted": true }`。

### 1.4 HTTP 状态码与业务错误码

| HTTP | 场景 | 业务码示例 |
| --- | --- | --- |
| 200 | 查询、更新、删除成功 | 0 |
| 201 | 创建成功 | 0 |
| 400 | 参数缺失、格式错误、长度/枚举越界 | 10001、10002、10003 |
| 401 | 未携带令牌、令牌过期或无效、授权凭证无效 | 10101、10102、20101 |
| 403 | 无权限、账号被封禁 | 10103、10104 |
| 404 | 资源不存在或不属于当前用户 | 10201、30101 |
| 409 | 唯一约束冲突、重复提交 | 10202、60101、60102、60103 |
| 422 | 业务规则不满足（状态流转、地址解析、内容安全） | 10203、30102~30104、50101、60104、60106 |
| 429 | 触发频控 | 10204 |
| 500 | 未预期异常 | 10500 |

| 业务码 | 含义 | HTTP |
| --- | --- | --- |
| 0 | 成功 | 200/201 |
| 10001 | 参数校验失败（`data` 内含字段与原因） | 400 |
| 10002 | 请求体格式错误 | 400 |
| 10003 | 分页或批量数量超限 | 400 |
| 10101 | 未登录或缺少令牌 | 401 |
| 10102 | 令牌无效或已过期 | 401 |
| 10103 | 账号已被封禁 | 403 |
| 10104 | 无操作权限 | 403 |
| 10105 | 账号或密码错误 | 401 |
| 10201 | 资源不存在 | 404 |
| 10202 | 数据冲突 | 409 |
| 10203 | 业务规则不满足 | 422 |
| 10204 | 请求过于频繁 | 429 |
| 10500 | 服务端错误 | 500 |
| 20101 | 抖音授权凭证无效或已使用 | 401 |
| 30101 | 偏好不存在或不属于当前用户 | 404 |
| 30102 | 自定义描述未通过内容安全校验 | 422 |
| 30103 | 无法解析自定义描述 | 422 |
| 30104 | 未选择生效偏好 | 422 |
| 40101 | 店铺或菜品已下架、不可见 | 404 |
| 40101 | 店铺或菜品已下架 | 404 |
| 50101 | 教程当前状态不允许该操作 | 422 |
| 50102 | 标签数量不合法 | 400 |
| 60101 | 同店同菜已存在 | 409 |
| 60102 | 菜品名称已存在 | 409 |
| 60103 | 分类或词条名称已存在 | 409 |
| 60104 | 地址解析失败 | 422 |
| 60105 | 团购链接格式不合法 | 400 |
| 60106 | 驳回或下架原因缺失 | 400 |

### 1.5 分页、排序与通用参数

| 参数 | 类型 | 必填 | 默认 | 校验 |
| --- | --- | --- | --- | --- |
| page | integer | 否 | 1 | ≥1 |
| pageSize | integer | 否 | 20 | 1~50 |
| sort | string | 否 | 接口默认 | 仅允许接口列出的枚举值 |

分页响应：

```json
{
  "list": [],
  "page": 1,
  "pageSize": 20,
  "total": 0,
  "hasMore": false
}
```

### 1.6 字段类型约定

| 类型 | 约定 |
| --- | --- |
| ID | 统一以字符串返回（避免 JS 精度丢失），请求中接受字符串 |
| 时间 | ISO-8601 带时区，如 `2026-12-05T18:30:00+08:00`；数据库按 UTC 存储 |
| 枚举 | 接口使用大写英文，数据库使用 TINYINT，映射见 1.7 |
| URL | 必须为 `https`，长度 ≤1024 |
| 金额 | 本期无金额字段 |
| null | 未设置时显式返回 `null`，不省略字段 |

### 1.7 枚举映射

| 字段 | 接口值 | 数据库值 |
| --- | --- | --- |
| 用户状态 | `ACTIVE` / `BANNED` / `CANCELLED` | 1 / 2 / 3 |
| 后台角色 | `SUPER_ADMIN` / `OPERATOR` | 1 / 2 |
| 店铺、菜品、店铺菜品状态 | `ONLINE` / `OFFLINE` | 1 / 2 |
| 制作菜品状态 | `ACTIVE` / `DISABLED` | 1 / 2 |
| 教程状态 | `PENDING` / `APPROVED` / `REJECTED` / `OFFLINE` / `DELETED` | 0 / 1 / 2 / 3 / 4 |
| 教程来源 | `USER` / `ADMIN` | 1 / 2 |
| 标签类型 | `STATUS` / `EXCLUDE` | 1 / 2 |
| 偏好条件类型 | `TAG` / `EXCLUDE` | 1 / 2 |
| 浏览对象类型 | `SHOP` / `TUTORIAL` | 1 / 2 |
| 抽取条件类型 | `ANY` / `PREFERENCE` | —（仅接口层） |

### 1.8 参数校验总则

1. 所有字符串去除首尾空格后校验；空白视为未填写。
2. 服务端按数据库字段长度校验，不允许依赖前端限制。
3. 查询参数中的枚举必须命中白名单，未知值返回 400 / 10001。
4. 批量接口单次最多 50 条，超出返回 400 / 10003。
5. 数组字段去重后校验；重复项不报错，按去重结果处理。
6. 时间范围查询要求 `from ≤ to`，跨度不超过 366 天。
7. 内容安全校验在写接口内同步执行，未通过返回 422 / 30102。
8. 偏好 20 条、标签 10 个、批量 50 条为服务端保护性上限，不改变业务语义，仅防止异常调用。

### 1.9 权限矩阵

| 能力 | 超管 | 运营 |
| --- | --- | --- |
| 店铺、店铺菜品、点餐菜品、分类、词条、教程素材、审核 | 可 | 可 |
| 用户列表、封禁/解封 | 可 | 不可 |
| 后台账号管理 | 可 | 不可 |
| 操作日志 | 可 | 不可 |

---

## 2. 共享数据模型（响应字段）

### 2.1 UserVO

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| id | string | 用户 ID |
| nickname | string | 昵称 |
| avatarCode | string\|null | 预设头像编码 |
| avatarUrl | string\|null | 头像地址 |
| status | string | ACTIVE / BANNED / CANCELLED |
| firstAuthorizedAt | string | 首次授权时间 |

### 2.2 TagVO

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| id | string | 词条 ID |
| name | string | 名称 |
| type | string | STATUS / EXCLUDE |

### 2.3 DishVO（点餐菜品）

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| id | string | 菜品 ID |
| name | string | 名称 |
| coverUrl | string | 封面 |
| tags | TagVO[] | 标签 |
| status | string | ONLINE / OFFLINE（用户端仅返回已上架） |

### 2.4 ShopVO

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| id | string | 店铺 ID |
| name | string | 名称 |
| coverUrl | string | 封面 |
| category | object | `{id, name}` |
| region | object | `{id, name}` |
| address | string | 地址 |
| longitude / latitude | number | 坐标 |
| distanceMeters | integer\|null | 距离，缺少定位时为 null |
| grouponShopUrl | string\|null | 团购店铺页链接 |
| status | string | ONLINE / OFFLINE |

### 2.5 ShopDishVO

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| id | string | 店铺菜品 ID |
| dish | DishVO | 菜品 |
| grouponUrl | string | 团购链接 |
| status | string | ONLINE / OFFLINE |

### 2.6 TutorialVO

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| id | string | 教程 ID |
| title | string | 标题 |
| coverUrl | string | 封面 |
| videoUrl | string | 视频地址 |
| durationSeconds | integer\|null | 时长 |
| status | string | 教程状态 |
| source | string | USER / ADMIN |
| author | object\|null | `{id, nickname}`，运营素材为 null |
| dish | object | `{id, name, tags: TagVO[]}`（制作菜品） |
| publishedAt | string\|null | 上线时间 |
| rejectReason / offlineReason | string\|null | 驳回 / 下架原因 |
| createdAt | string | 提交时间 |

### 2.7 PreferenceVO

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| id | string | 偏好 ID |
| rawText | string | 原始描述 |
| conditions | object[] | `{type: TAG\|EXCLUDE, tagId?, tagName?, keyword?}` |
| createdAt | string | 创建时间 |

### 2.8 HistoryVO

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| id | string | 历史 ID |
| targetType | string | SHOP / TUTORIAL |
| viewedAt | string | 最近浏览时间 |
| shop | ShopVO\|null | targetType=SHOP 时有值 |
| tutorial | TutorialVO\|null | targetType=TUTORIAL 时有值 |

---

## 3. 用户端接口

### 3.1 公共配置

#### 3.1.1 GET /api/v1/config
- 用途：获取小程序运行参数。
- 鉴权：否。
- 参数：无。
- 响应 `data`：`drawRadiusKm`（integer）、`historyLimit`（integer，固定 100）、`pageSize`（integer）、`tutorialTabEnabled`（boolean，首版 false）、`avatarCodes`（string[]，预设头像编码）。
- 规则：参数由服务端配置下发，客户端不得写死半径与上限。

#### 3.1.2 GET /api/v1/regions
- 用途：获取启用区域列表，供定位降级与商城筛选。
- 鉴权：否。
- 参数：无（仅返回 `status=ENABLED`，按 `sort_order` 升序）。
- 响应 `data`：`list`，元素 `{id, name, adcode, level}`。
- 规则：停用区域不返回；列表可缓存 30 分钟。

#### 3.1.3 GET /api/v1/shop-categories
- 用途：商城“按分类筛选”的选项来源。
- 鉴权：否。
- 参数：无。
- 响应 `data`：`list`，元素 `{id, name}`，按 `sortOrder` 升序。
- 规则：仅返回启用分类；停用分类不进入筛选选项，但存量店铺仍可展示（FR-A-041）；列表可缓存 30 分钟。

### 3.2 账号（U4）

#### 3.2.1 POST /api/v1/auth/douyin/login
- 用途：抖音授权登录，首次自动建号。
- 鉴权：否。
- 请求体：

| 字段 | 类型 | 必填 | 校验 |
| --- | --- | --- | --- |
| code | string | 是 | 长度 1~128，抖音授权临时凭证 |
| nickname | string | 否 | 用户主动授权时提交，去空格后 1~32 字符 |
| avatarUrl | string | 否 | 用户主动授权时提交，http/https，长度 ≤512 |

- 响应 `data`：`token`（string）、`expiresIn`（integer，秒）、`user`（UserVO）、`isNewUser`（boolean）。
- 规则：服务端以 code 换取抖音用户标识；首次创建时写入抖音昵称与头像；已有用户仅在昵称仍为 openid 尾号生成的默认值时自动替换为抖音昵称，并补齐缺失头像，不覆盖用户已修改的资料；被封禁账号返回 403 / 10103，不签发令牌。
- 错误：401 / 20101。

#### 3.2.2 POST /api/v1/auth/logout
- 用途：退出登录，令当前令牌立即失效。
- 鉴权：是。
- 请求体：无。
- 响应 `data`：`{ "logout": true }`。
- 规则：`token_version` 自增；重复调用幂等返回成功。

#### 3.2.3 GET /api/v1/me
- 用途：获取当前登录用户资料与统计。
- 鉴权：是。
- 参数：无。
- 响应 `data`：`user`（UserVO）、`stats`（`{preferenceCount, historyCount, tutorialCount}`）。
- 规则：`tutorialCount` 仅统计未删除教程；封禁用户仍可读取。

#### 3.2.4 PATCH /api/v1/me
- 用途：修改昵称或头像。
- 鉴权：是。
- 请求体：

| 字段 | 类型 | 必填 | 校验 |
| --- | --- | --- | --- |
| nickname | string | 否 | 去空格后 1~12 字符，禁止纯空白 |
| avatarCode | string | 否 | 必须命中预设头像编码集合 |

- 响应 `data`：UserVO。
- 规则：至少传一个字段；只传一个字段时另一个保持不变；`avatarUrl` 由预设编码映射，不接受客户端直传 URL。
- 错误：400 / 10001、403 / 10103。

#### 3.2.5 DELETE /api/v1/me
- 用途：注销账号。
- 鉴权：是。
- 请求体：`{ "confirm": true }`。
- 响应 `data`：`{ "deleted": true }`。
- 规则：`confirm` 必须为 true；服务端清空抖音标识、脱敏昵称、清空头像、置为 CANCELLED、递增 `token_version`；物理删除偏好与浏览历史；名下教程置 OFFLINE 并记录下架原因；不可恢复。

### 3.3 偏好与自定义解析（U5 / U7）

#### 3.3.1 POST /api/v1/preferences
- 用途：提交自定义描述，解析并保存为偏好。
- 鉴权：是（未登录返回 401，前端需先授权）。
- 请求体：

| 字段 | 类型 | 必填 | 校验 |
| --- | --- | --- | --- |
| rawText | string | 是 | 去空格后 1~200 字符 |

- 响应 `data`：PreferenceVO。
- 规则：先内容安全校验，未通过返回 422 / 30102；解析失败或超时返回 422 / 30103，且不保存、不覆盖已有偏好；解析成功自动保存并返回可读条件；同一条生效偏好数量上限 20 条，超出返回 422 / 10203。
- 错误：422 / 30102、30103。

#### 3.3.2 GET /api/v1/preferences
- 用途：获取当前用户的偏好列表，供抽取勾选与“我的偏好”展示。
- 鉴权：是。
- 参数：无（仅返回生效条目，按创建时间倒序）。
- 响应 `data`：`list`（PreferenceVO 数组），不分页（上限 20）。

#### 3.3.3 DELETE /api/v1/preferences/{id}
- 用途：删除单条偏好。
- 鉴权：是。
- 路径参数：`id`，偏好 ID。
- 响应 `data`：`{ "deleted": true }`。
- 规则：仅可删除本人偏好，否则 404 / 30101；删除后立即不参与抽取；逻辑删除并保留记录。

#### 3.3.4 DELETE /api/v1/preferences
- 用途：清空全部偏好。
- 鉴权：是。
- 响应 `data`：`{ "deleted": true, "count": 3 }`。
- 规则：幂等；无偏好时返回 `count=0`。

### 3.4 抽取（U1）

#### 3.4.1 POST /api/v1/draw/order
- 用途：点餐模式抽取一个菜品及附近在售店铺。
- 鉴权：是。
- 请求体：

| 字段 | 类型 | 必填 | 校验 |
| --- | --- | --- | --- |
| locationMode | string | 是 | `GPS` 或 `REGION` |
| latitude | number | 条件必填 | `locationMode=GPS` 必填，-90~90 |
| longitude | number | 条件必填 | `locationMode=GPS` 必填，-180~180 |
| regionId | string | 条件必填 | `locationMode=REGION` 必填，须为启用区域 |
| conditionType | string | 是 | `ANY` / `PREFERENCE` |
| preferenceIds | string[] | 条件必填 | `conditionType=PREFERENCE` 时 1~20 个，且均属本人生效偏好 |

- 响应 `data`：

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| result | object\|null | 抽中结果，空候选时为 null |
| emptyReason | string\|null | `NO_CANDIDATE` / `SHOPS_OFFLINE` |
| appliedConditions | object[] | 本次生效条件（标签 / 排除项），ANY 时为空数组 |
| result.dish | DishVO | 菜品 |
| result.shops | ShopVO[] | 范围内全部在售店铺，按距离升序 |
| result.totalShops | integer | 店铺数量 |

- 规则：
  1. 位置过滤：GPS 取半径内（配置 3 公里）已上架店铺；REGION 取所选区域。
  2. 候选集 = 店铺已上架 + 店铺未删除 + 店铺菜品已上架 + 点餐菜品已上架未删除，按菜品去重。
  3. `ANY` 不附加标签条件；`PREFERENCE` 取所选偏好：标签并集命中，排除食材全部避开（R21）。
  4. 候选为空返回 200，`result=null`、`emptyReason=NO_CANDIDATE`，不视为错误。
  5. 抽取不记录历史、不做去重；同一秒重复请求允许产生不同结果。
  6. 结果中的店铺来源于本次请求的同一批候选，避免展示范围外店铺。
- 错误：400 / 10001、422 / 30104（未选偏好）、401 / 10101。

#### 3.4.2 POST /api/v1/draw/cook
- 用途：做饭模式抽取一个菜品及其全部可观看教程。
- 鉴权：是。
- 请求体：`conditionType`、`preferenceIds`，同 3.4.1；不需要位置参数。
- 响应 `data`：`result`（`{dish, tutorials: TutorialVO[], totalTutorials}`）、`emptyReason`（`NO_CANDIDATE`）、`appliedConditions`。
- 规则：候选 = 制作菜品 ACTIVE 且未删除，且存在 `APPROVED` 未删除教程；结果列出该菜品全部可观看教程，按发布时间倒序；条件过滤同 3.4.1。
- 错误：同 3.4.1。

### 3.5 商城（U2）

#### 3.5.1 GET /api/v1/mall/shops
- 用途：商城店铺 Tab 列表。
- 鉴权：否。
- 参数：

| 参数 | 类型 | 必填 | 校验 |
| --- | --- | --- | --- |
| regionId | string | 否 | 区域 ID |
| categoryId | string | 否 | 分类 ID，仅启用分类 |
| keyword | string | 否 | 1~30 字符，匹配店铺名称前缀 |
| latitude / longitude | number | 否 | 同时提供才计算距离 |
| page / pageSize | integer | 否 | 见 1.5 |

- 响应 `data`：分页结构，`list` 为 ShopVO（含 `distanceMeters`）。
- 规则：仅返回上架且未删除店铺；默认按距离升序，无坐标时按创建时间倒序；筛选选项来自 3.1.3，停用分类不出现在筛选项。
- 错误：400 / 10001。

#### 3.5.2 GET /api/v1/mall/dishes
- 用途：商城菜品 Tab 列表。
- 鉴权：否。
- 参数：`regionId`、`keyword`（1~30）、`latitude`/`longitude`、`page`/`pageSize`。
- 响应 `data`：分页结构，`list` 元素为 DishVO 加 `nearbyShopCount`（integer）。
- 规则：仅返回上架未删除且至少有一条在售店铺菜品的菜品；`nearbyShopCount` 为所选区域或半径内店铺数量。

#### 3.5.3 GET /api/v1/shops/{id}
- 用途：店铺详情与在售菜品。
- 鉴权：否。
- 路径参数：`id`。
- 参数：`latitude`/`longitude` 可选，用于距离。
- 响应 `data`：`shop`（ShopVO）、`dishes`（ShopDishVO 数组，仅上架）。
- 规则：店铺下架或删除返回 404 / 40101。

#### 3.5.4 GET /api/v1/dishes/{id}
- 用途：菜品详情与附近在售店铺。
- 鉴权：否。
- 路径参数：`id`；查询参数 `regionId`、`latitude`/`longitude` 可选。
- 响应 `data`：`dish`（DishVO）、`shops`（ShopVO 数组，按距离升序）。
- 规则：菜品下架或删除返回 404 / 40101；`shops` 仅含上架店铺且店铺菜品上架。

#### 3.5.5 GET /api/v1/search
- 用途：同时搜索店铺与菜品。
- 鉴权：否。
- 参数：`keyword` 必填 1~30；`regionId`、`latitude`/`longitude` 可选；`page`/`pageSize` 作用于两组结果。
- 响应 `data`：`shops`（分页结构，ShopVO）、`dishes`（分页结构，DishVO）。
- 规则：关键词为空返回 400；两组结果各自分页，`total` 独立；无结果返回空列表而非错误。

### 3.6 教程（U3）

#### 3.6.1 GET /api/v1/tutorials
- 用途：教程信息流 / 搜索（二期开放 Tab，首版仅接口可用）。
- 鉴权：否。
- 参数：`keyword`（1~30，匹配标题或制作菜品名）、`page`/`pageSize`。
- 响应 `data`：分页结构，`list` 为 TutorialVO。
- 规则：仅返回 APPROVED 且未删除教程，按 `publishedAt` 倒序；运营素材与用户教程混排。

#### 3.6.2 GET /api/v1/tutorials/{id}
- 用途：教程详情与播放。
- 鉴权：否（首版由抽取结果页进入同样调用）。
- 路径参数：`id`。
- 响应 `data`：TutorialVO。
- 规则：仅 APPROVED 且未删除可访问；作者本人可通过“我的发布”查看其他状态（见 3.6.4）；下架/删除返回 404。

#### 3.6.3 POST /api/v1/tutorials
- 用途：用户发布教程（二期）。
- 鉴权：是。
- 请求体：

| 字段 | 类型 | 必填 | 校验 |
| --- | --- | --- | --- |
| title | string | 是 | 1~100 字符，内容安全校验 |
| videoUrl | string | 是 | https，≤1024，须为已确认上传对象 |
| coverUrl | string | 是 | https，≤512 |
| dishName | string | 是 | 1~60 字符；同名归入，不存在则新建制作菜品 |
| tagIds | string[] | 是 | 1~10 个，均须为启用词条 |

- 响应 `data`：TutorialVO（`status=PENDING`）。
- 规则：提交后待审核，不进入浏览、搜索与抽取池；菜名归入按 `cooking_dish.name_active` 匹配；标签打在菜品上，同菜品已有标签时以本次提交为准并集更新。
- 错误：400 / 10001、50102、422 / 30102。

#### 3.6.4 GET /api/v1/me/tutorials
- 用途：我的发布列表。
- 鉴权：是。
- 参数：`status`（可选，PENDING/APPROVED/REJECTED/OFFLINE）、`page`/`pageSize`。
- 响应 `data`：分页结构，`list` 为 TutorialVO。
- 规则：仅返回本人教程，含驳回与下架原因；DELETED 不返回。

#### 3.6.5 DELETE /api/v1/tutorials/{id}
- 用途：作者删除自己的教程（二期）。
- 鉴权：是。
- 路径参数：`id`。
- 响应 `data`：`{ "deleted": true }`。
- 规则：仅作者本人可删除，否则 404；APPROVED、PENDING、REJECTED、OFFLINE 均可删除，已删除返回幂等成功；删除后即时退出浏览、搜索与抽取池；管理端保留记录。

### 3.7 浏览历史（U5）

#### 3.7.1 POST /api/v1/history
- 用途：记录一次浏览（详情页打开时由客户端调用，避免 GET 产生副作用）。
- 鉴权：是。
- 请求体：

| 字段 | 类型 | 必填 | 校验 |
| --- | --- | --- | --- |
| targetType | string | 是 | SHOP / TUTORIAL |
| targetId | string | 是 | 对应对象存在且可见 |

- 响应 `data`：`{ "recorded": true }`。
- 规则：同一用户同一对象只保留一条，重复浏览更新 `viewedAt`；写入后按时间倒序裁剪至 100 条；目标不可见返回 404 / 10201，不写入。

#### 3.7.2 GET /api/v1/history
- 用途：浏览历史列表，分店铺 / 视频两类。
- 鉴权：是。
- 参数：`targetType`（可选，SHOP/TUTORIAL）、`page`/`pageSize`。
- 响应 `data`：分页结构，`list` 为 HistoryVO（对象已被删除时 `shop`/`tutorial` 为 null）。
- 规则：按 `viewedAt` 倒序；每用户最多 100 条。

#### 3.7.3 DELETE /api/v1/history/{id}
- 用途：删除单条历史。
- 鉴权：是。
- 路径参数：`id`。
- 响应 `data`：`{ "deleted": true }`。
- 规则：仅本人历史，否则 404。

#### 3.7.4 DELETE /api/v1/history
- 用途：清空历史。
- 鉴权：是。
- 参数：`targetType` 可选（仅清空某一类）。
- 响应 `data`：`{ "deleted": true, "count": 12 }`。
- 规则：幂等。

### 3.8 文件上传

#### 3.8.1 POST /api/v1/files/presign
- 用途：申请对象存储直传凭证。
- 鉴权：是。
- 请求体：

| 字段 | 类型 | 必填 | 校验 |
| --- | --- | --- | --- |
| scene | string | 是 | AVATAR / TUTORIAL_VIDEO / TUTORIAL_COVER |
| fileName | string | 是 | 1~100，含合法扩展名 |
| contentType | string | 是 | 白名单：image/jpeg、image/png、video/mp4、video/quicktime |
| size | integer | 条件必填 | 头像 ≤2MB；封面 ≤10MB；视频不设业务上限（遵循 R17），仅受对象存储单对象限制 |

- 响应 `data`：`uploadUrl`、`objectKey`、`expiresAt`、`publicUrl`。
- 规则：头像与封面仅图片；教程视频仅视频；凭证 15 分钟有效；objectKey 由服务端生成，禁止客户端自定义路径。

#### 3.8.2 POST /api/v1/files/confirm
- 用途：上传完成后确认对象可用。
- 鉴权：是。
- 请求体：`objectKey`（string，必填）、`scene`（同 3.8.1）。
- 响应 `data`：`{ "url": "https://...", "confirmed": true }`。
- 规则：服务端校验对象存在、大小与类型，返回可访问 URL；未确认的对象不得用于发布或资料修改；同一 objectKey 重复确认幂等。

---

## 4. 管理端接口

### 4.1 登录与当前账号

#### 4.1.1 POST /api/v1/admin/auth/login
- 鉴权：否。
- 请求体：`username`（1~50）、`password`（6~64）。
- 响应 `data`：`token`、`expiresIn`、`profile`（`{id, username, displayName, role}`）。
- 规则：账号停用返回 403 / 10103；连续失败按 IP + 账号限频，超限 429 / 10204；登录成功写入操作日志。
- 错误：401 / 10105（账号或密码错误，统一提示）、429 / 10204。

#### 4.1.2 POST /api/v1/admin/auth/logout
- 鉴权：是。
- 响应 `data`：`{ "logout": true }`。

#### 4.1.3 GET /api/v1/admin/me
- 鉴权：是。
- 响应 `data`：`{id, username, displayName, role, menus: string[]}`。
- 规则：`menus` 按角色返回，运营不含用户管理、后台账号、操作日志。

### 4.2 用户管理（超管）

#### 4.2.1 GET /api/v1/admin/users
- 鉴权：是，超管。
- 参数：`keyword`（1~30，昵称模糊）、`status`（ACTIVE/BANNED/CANCELLED）、`page`/`pageSize`。
- 响应 `data`：分页结构，`list` 元素 `{id, nickname, avatarUrl, status, firstAuthorizedAt, lastLoginAt, tutorialCount}`。
- 规则：不返回抖音标识与任何敏感凭据；`tutorialCount` 仅统计未删除教程。

#### 4.2.2 GET /api/v1/admin/users/{id}
- 鉴权：超管。
- 响应 `data`：`user`（UserVO）、`ban`（`{reason, bannedAt, bannedBy}` 或 null）、`stats`（`{preferenceCount, historyCount, tutorialCount}`）。

#### 4.2.3 POST /api/v1/admin/users/{id}/ban
- 鉴权：超管。
- 请求体：`reason`（1~255，必填）。
- 响应 `data`：UserVO。
- 规则：已封禁返回 409 / 10202；封禁后该用户后续请求统一返回 403 / 10103（每次请求校验状态）；写操作日志。

#### 4.2.4 POST /api/v1/admin/users/{id}/unban
- 鉴权：超管。
- 请求体：无（可带 `remark` ≤255，可选）。
- 响应 `data`：UserVO。
- 规则：仅 BANNED 可解封；重复解封幂等；写操作日志。

### 4.3 店铺管理（A3）

**写入字段（POST / PUT）**

| 字段 | 类型 | 必填 | 校验 |
| --- | --- | --- | --- |
| name | string | 是 | 1~80 |
| coverUrl | string | 是 | https，≤512 |
| categoryId | string | 是 | 存在且启用 |
| address | string | 是 | 1~255；保存时由服务端解析坐标与区域 |
| longitude / latitude | number | 否 | 仅回显；提交值以服务端解析结果为准 |
| grouponShopUrl | string | 否 | https，≤1024 |
| status | string | 否 | ONLINE / OFFLINE，默认 ONLINE |

#### 4.3.1 GET /api/v1/admin/shops
- 鉴权：是（超管 / 运营）。
- 参数：`keyword`（1~80）、`categoryId`、`regionId`、`status`、`page`/`pageSize`。
- 响应 `data`：分页结构，`list` 为 ShopVO 加 `createdAt`、`categoryStatus`（ENABLED/DISABLED，用于 FR-A-041 的“分类待调整”标记）。

#### 4.3.2 POST /api/v1/admin/shops
- 鉴权：是。
- 请求体：见上表。
- 响应 `data`：ShopVO（HTTP 201）。
- 规则：地址解析失败返回 422 / 60104，不保存；区域由 adcode 映射自动写入；写操作日志。
- 错误：422 / 60104、400 / 10001。

#### 4.3.3 GET /api/v1/admin/shops/{id}
- 鉴权：是。
- 响应 `data`：`shop`（ShopVO，含 category、region、createdAt、categoryStatus）、`dishCount`。

#### 4.3.4 PUT /api/v1/admin/shops/{id}
- 鉴权：是。
- 请求体：同 4.3 写入字段（整体替换，必填字段必须全部提供，由前端回填完整表单）。
- 响应 `data`：ShopVO。
- 规则：地址变更必须重新解析成功；写操作日志。

#### 4.3.5 PATCH /api/v1/admin/shops/{id}/status
- 鉴权：是。
- 请求体：`status`（ONLINE/OFFLINE，必填）。
- 响应 `data`：ShopVO。
- 规则：下架后其店铺菜品不再进入商城、搜索与抽取池，无需逐条修改；写操作日志。

#### 4.3.6 DELETE /api/v1/admin/shops/{id}
- 鉴权：是。
- 响应 `data`：`{ "deleted": true }`。
- 规则：逻辑删除；仍存在店铺菜品时允许删除店铺记录，但菜品查询随店铺删除自动失效；写操作日志；重复删除幂等。

### 4.4 店铺菜品（A3）

#### 4.4.1 GET /api/v1/admin/shops/{id}/dishes
- 鉴权：是。
- 参数：`status`（ONLINE/OFFLINE）、`page`/`pageSize`。
- 响应 `data`：分页结构，`list` 为 ShopDishVO 加 `updatedAt`。

#### 4.4.2 POST /api/v1/admin/shops/{id}/dishes
- 鉴权：是。
- 请求体：`dishId`（必填）、`grouponUrl`（必填，https，≤1024）。
- 响应 `data`：ShopDishVO（201）。
- 规则：同店同菜重复返回 409 / 60101；菜品必须存在且未删除；写操作日志。

#### 4.4.3 PATCH /api/v1/admin/shop-dishes/{id}
- 鉴权：是。
- 请求体：`grouponUrl`（可选）、`status`（可选）。
- 响应 `data`：ShopDishVO。
- 规则：至少一个字段；链接格式非法返回 400 / 60105；写操作日志。

#### 4.4.4 DELETE /api/v1/admin/shop-dishes/{id}
- 鉴权：是。
- 响应 `data`：`{ "deleted": true }`。
- 规则：物理删除；写操作日志。

#### 4.4.5 POST /api/v1/admin/shop-dishes/batch-status
- 鉴权：是。
- 请求体：`ids`（1~50 个）、`status`（ONLINE/OFFLINE）。
- 响应 `data`：`results` 数组，元素 `{id, success, code, message}`。
- 规则：逐条处理并逐条反馈（FR-A-034）；部分失败仍返回 200，由 `results` 体现；写操作日志汇总一条。

### 4.5 点餐菜品库（A4）

**写入字段**

| 字段 | 类型 | 必填 | 校验 |
| --- | --- | --- | --- |
| name | string | 是 | 1~60，未删除菜品内唯一 |
| coverUrl | string | 是 | https，≤512 |
| tagIds | string[] | 是 | 0~10 个，须为启用词条 |
| status | string | 否 | ONLINE / OFFLINE，默认 ONLINE |

#### 4.5.1 GET /api/v1/admin/dishes
- 鉴权：是。
- 参数：`keyword`（1~60）、`tagId`、`status`、`page`/`pageSize`。
- 响应 `data`：分页结构，`list` 元素为 DishVO 加 `shopCount`、`createdAt`。

#### 4.5.2 POST /api/v1/admin/dishes
- 鉴权：是。
- 请求体：见上表。
- 响应 `data`：DishVO（201）。
- 规则：名称重复返回 409 / 60102，提示归入已有菜品；写操作日志。

#### 4.5.3 GET /api/v1/admin/dishes/{id}
- 鉴权：是。
- 响应 `data`：DishVO 加 `shopCount`、`createdAt`、`updatedAt`。

#### 4.5.4 PUT /api/v1/admin/dishes/{id}
- 鉴权：是。
- 请求体：同写入字段（整体替换，必填字段必须全部提供）。
- 响应 `data`：DishVO。
- 规则：改名需重新校验唯一；标签整体替换；写操作日志。

#### 4.5.5 PATCH /api/v1/admin/dishes/{id}/status
- 鉴权：是。
- 请求体：`status`。
- 响应 `data`：DishVO。
- 规则：下架后关联店铺菜品同步失效（查询过滤实现）；写操作日志。

#### 4.5.6 DELETE /api/v1/admin/dishes/{id}
- 鉴权：是。
- 响应 `data`：`{ "deleted": true }`。
- 规则：逻辑删除；存在店铺菜品关联时允许删除，但关联条目不再生效；写操作日志。

#### 4.5.7 GET /api/v1/admin/dishes/{id}/shops
- 鉴权：是。
- 参数：`page`/`pageSize`。
- 响应 `data`：分页结构，`list` 元素 `{shopDishId, shopId, shopName, status, grouponUrl}`。
- 规则：用于判断下架影响（FR-A-055）。

### 4.6 分类与标签词条（A5）

**分类写入字段**：`name`（1~30，唯一）、`sortOrder`（0~9999）、`status`（ENABLED/DISABLED）。
**词条写入字段**：`name`（1~30，唯一）、`type`（STATUS/EXCLUDE）、`sortOrder`、`status`。

#### 4.6.1 GET /api/v1/admin/shop-categories
- 鉴权：是。
- 参数：`status` 可选。
- 响应 `data`：`list`（`{id, name, sortOrder, status, shopCount}`），按 `sortOrder` 升序。

#### 4.6.2 POST /api/v1/admin/shop-categories
- 鉴权：是。
- 请求体：分类写入字段。
- 响应 `data`：分类对象（201）。
- 规则：名称重复 409 / 60103；写操作日志。

#### 4.6.3 PATCH /api/v1/admin/shop-categories/{id}
- 鉴权：是。
- 请求体：`name`、`sortOrder`、`status` 任选。
- 响应 `data`：分类对象。
- 规则：停用后不出现在录入与筛选项，存量店铺保留分类；写操作日志。

#### 4.6.4 GET /api/v1/admin/tags
- 鉴权：是。
- 参数：`keyword`（1~30）、`status`、`type`。
- 响应 `data`：`list`（`{id, name, type, sortOrder, status}`）。引用数量通过 4.6.7 单独查询。

#### 4.6.5 POST /api/v1/admin/tags
- 鉴权：是。
- 请求体：词条写入字段。
- 响应 `data`：词条对象（201）。
- 规则：名称重复 409 / 60103。

#### 4.6.6 PATCH /api/v1/admin/tags/{id}
- 鉴权：是。
- 请求体：`name`、`type`、`sortOrder`、`status` 任选。
- 响应 `data`：词条对象。
- 规则：停用不解除既有菜品关联（FR-A-062）；`type` 变更仅影响后续解析，不改存量偏好条件。

#### 4.6.7 GET /api/v1/admin/tags/{id}/usage
- 鉴权：是。
- 响应 `data`：`{dishCount, cookingDishCount, preferenceCount}`。
- 规则：统计未删除菜品与生效偏好中的引用（FR-A-063）。

### 4.7 教程素材（A6，首版）

**写入字段**

| 字段 | 类型 | 必填 | 校验 |
| --- | --- | --- | --- |
| title | string | 是 | 1~100 |
| videoUrl | string | 是 | https，≤1024，已确认上传 |
| coverUrl | string | 是 | https，≤512 |
| dishName | string | 是 | 1~60；同名归入，不存在则新建制作菜品 |
| tagIds | string[] | 是 | 1~10 个，启用词条 |

#### 4.7.1 GET /api/v1/admin/tutorials
- 鉴权：是。
- 参数：`source`（ADMIN/USER）、`status`、`keyword`（1~100）、`from`/`to`（提交时间）、`page`/`pageSize`。
- 响应 `data`：分页结构，`list` 为 TutorialVO 加 `createdAt`。

#### 4.7.2 POST /api/v1/admin/tutorials
- 鉴权：是。
- 请求体：见上表。
- 响应 `data`：TutorialVO（201，`source=ADMIN`、`status=APPROVED`、`publishedAt=当前时间`）。
- 规则：保存即上线并进入制作菜品池（FR-A-090）；菜名归入或新建（FR-A-091）；标签打在菜品上；写操作日志。

#### 4.7.3 PUT /api/v1/admin/tutorials/{id}
- 鉴权：是。
- 请求体：同写入字段（整体替换，必填字段必须全部提供）。
- 响应 `data`：TutorialVO。
- 规则：仅素材（`source=ADMIN`）可编辑；菜名变更时新建或归入目标菜品；写操作日志。

#### 4.7.4 PATCH /api/v1/admin/tutorials/{id}/status
- 鉴权：是。
- 请求体：`status`（OFFLINE/APPROVED）、`reason`（转 OFFLINE 时必填 1~255）。
- 响应 `data`：TutorialVO。
- 规则：下线后即时退出教程列表、搜索与抽取池；重新上线恢复；写操作日志。
- 错误：422 / 50101（状态不允许）、400 / 60106。

#### 4.7.5 DELETE /api/v1/admin/tutorials/{id}
- 鉴权：是。
- 响应 `data`：`{ "deleted": true }`。
- 规则：`status=DELETED + deleted_at`，保留记录与日志；即时退出所有入口。

### 4.8 内容审核（A7，二期）

#### 4.8.1 GET /api/v1/admin/reviews
- 鉴权：是。
- 参数：`status`（默认 PENDING）、`from`/`to`、`page`/`pageSize`。
- 响应 `data`：分页结构，`list` 为 TutorialVO（含作者、关联菜品与标签）。

#### 4.8.2 POST /api/v1/admin/reviews/{tutorialId}/approve
- 鉴权：是。
- 请求体：无。
- 响应 `data`：TutorialVO（`status=APPROVED`，`publishedAt=当前时间`）。
- 规则：仅 PENDING 可审核；通过后进入浏览、搜索与制作菜品池；写审核日志。
- 错误：422 / 50101。

#### 4.8.3 POST /api/v1/admin/reviews/{tutorialId}/reject
- 鉴权：是。
- 请求体：`reason`（1~255，必填）。
- 响应 `data`：TutorialVO（`status=REJECTED`）。
- 规则：原因写入 `reject_reason`，作者“我的发布”可见；写日志。

#### 4.8.4 POST /api/v1/admin/reviews/{tutorialId}/offline
- 鉴权：是。
- 请求体：`reason`（1~255，必填）。
- 响应 `data`：TutorialVO（`status=OFFLINE`）。
- 规则：仅 APPROVED 可下架；即时退出各入口与抽取池；写日志。

#### 4.8.5 PATCH /api/v1/admin/tutorials/{tutorialId}/dish-tags
- 鉴权：是（审核预览内使用）。
- 请求体：`tagIds`（1~10 个，启用词条）。
- 响应 `data`：`{ "dishId": "...", "tags": TagVO[] }`。
- 规则：整体替换该教程关联制作菜品的标签，作用于该菜品全部教程；写操作日志（FR-A-076）。
- 错误：400 / 50102、404 / 10201。

### 4.9 后台账号（A8，超管）

#### 4.9.1 GET /api/v1/admin/accounts
- 鉴权：超管。
- 参数：`status`、`page`/`pageSize`。
- 响应 `data`：分页结构，`list` 元素 `{id, username, displayName, role, status, lastLoginAt, createdAt}`；不返回密码摘要。

#### 4.9.2 POST /api/v1/admin/accounts
- 鉴权：超管。
- 请求体：`username`（4~50，唯一）、`password`（6~64）、`displayName`（1~50）、`role`（仅 `OPERATOR`）。
- 响应 `data`：账号对象（201）。
- 规则：账号重复 409 / 10202；写日志。

#### 4.9.3 PATCH /api/v1/admin/accounts/{id}/status
- 鉴权：超管。
- 请求体：`status`（ENABLED/DISABLED）。
- 响应 `data`：账号对象。
- 规则：不可停用自己；停用后该账号令牌立即失效；写日志。
- 错误：422 / 10203（停用自身）。

#### 4.9.4 POST /api/v1/admin/accounts/{id}/reset-password
- 鉴权：超管。
- 请求体：`newPassword`（6~64）。
- 响应 `data`：`{ "reset": true }`。
- 规则：重置后该账号旧令牌失效；写日志，日志不记录密码明文。

### 4.10 操作日志（A9，超管）

#### 4.10.1 GET /api/v1/admin/logs
- 鉴权：超管。
- 参数：`adminId`、`module`、`action`、`from`/`to`、`page`/`pageSize`。
- 响应 `data`：分页结构，`list` 元素 `{id, adminId, adminName, module, action, targetType, targetId, result, ip, createdAt, detail}`。
- 规则：只读；`detail` 为结构化对象，不包含密码与令牌；无新增、修改、删除接口。

---

## 5. 核心流程的接口编排

### 5.1 授权登录并点餐抽取

```mermaid
sequenceDiagram
    participant MP as 小程序
    participant API as 服务端
    participant DY as 抖音开放平台
    MP->>DY: 触发授权，获取 code
    MP->>API: POST /auth/douyin/login
    API->>DY: code 换取用户标识
    DY-->>API: open_id / union_id
    API-->>MP: token + user
    MP->>API: GET /preferences
    API-->>MP: 偏好列表
    MP->>API: POST /draw/order（GPS + PREFERENCE + preferenceIds）
    API->>API: 位置过滤 → 标签/排除过滤 → 随机
    API-->>MP: 菜品 + 店铺列表
```

### 5.2 自定义描述转偏好

1. `POST /preferences` 提交描述，服务端内容安全校验 → 解析 → 保存。
2. 返回 PreferenceVO，客户端展示可读条件。
3. 用户勾选该偏好后调用 `POST /draw/order` 或 `/draw/cook`。
4. 解析失败返回 422 / 30103，不落库、不抽取。

### 5.3 教程发布与审核（二期）

```mermaid
sequenceDiagram
    participant U as 用户
    participant API as 服务端
    participant A as 运营
    U->>API: POST /files/presign + 直传 + /files/confirm
    U->>API: POST /tutorials
    API-->>U: PENDING
    A->>API: GET /admin/reviews?status=PENDING
    A->>API: POST /admin/reviews/{id}/approve 或 /reject
    API-->>A: 更新状态
    U->>API: GET /me/tutorials
    API-->>U: 审核结果与原因
```

### 5.4 首版素材录入

1. 运营上传视频与封面（`/files/presign` → 直传 → `/files/confirm`）。
2. `POST /admin/tutorials` 录入，直接 APPROVED 并进入制作菜品池。
3. 下线用 `PATCH /admin/tutorials/{id}/status`，删除用 `DELETE`。

---

## 6. 一致性与完整性检查

### 6.1 需求覆盖

| 需求范围 | 接口 |
| --- | --- |
| FR-U-001~003 | 3.2.1、3.2.3、3.1.1 |
| FR-U-010~026 | 3.4.1、3.4.2、3.3 |
| FR-U-030~034 | 3.4.2 |
| FR-U-040~044 | 3.3.1 |
| FR-U-050~053 | 3.3.2~3.3.4、3.4.1 |
| FR-U-060~069 | 3.1.3、3.5.1~3.5.5 |
| FR-U-070~079 | 3.6.1~3.6.5 |
| FR-U-080~089 | 3.2.1~3.2.5 |
| FR-U-090~092 | 3.7.1~3.7.4 |
| FR-U-093~098 | 3.1.2、3.4.1 位置参数 |
| FR-A-001~006 | 4.1 |
| FR-A-010~014 | 4.2 |
| FR-A-020~025 | 4.3 |
| FR-A-030~034 | 4.4 |
| FR-A-040~042 | 4.6.1~4.6.3 |
| FR-A-050~055 | 4.5 |
| FR-A-060~063 | 4.6.4~4.6.7 |
| FR-A-070~076 | 4.8 |
| FR-A-080~082 | 4.10 |
| FR-A-090~093 | 4.7 |

### 6.2 与数据库设计的一致性

- 接口字段全部来自既有表字段或聚合计算，未新增数据库字段。
- 派生字段 `distanceMeters`、`nearbyShopCount`、`shopCount`、`dishCount`、`preferenceCount`、`tutorialCount` 由查询计算，不落库。
- 状态枚举与 `TINYINT` 映射在 1.7 明确定义，无隐式取值。
- `browse_history` 的去重与 100 条裁剪、`preference_condition` 的两类条件、`tutorial` 的审核字段均在接口规则中体现。
- 逻辑删除对象在用户端查询统一过滤；管理端可按需查询已删除记录仅限教程（`status=DELETED`）。

### 6.3 与架构的一致性

- 用户端与管理端共用 REST 服务，路径前缀区分；鉴权与角色校验落在接入层。
- 抽取由服务端完成候选构建与随机，接口不返回全量候选。
- 文件直传：presign 签发凭证、confirm 确认，与架构中的上传链路一致。
- 缓存策略不改变接口语义：区域、词条、商城列表可缓存，写接口后失效。

### 6.4 规范符合性

| 规范要求 | 落实 |
| --- | --- |
| 路径名词、方法语义 | GET 只读；POST 创建/动作；PUT 整体替换；PATCH 部分更新；DELETE 删除 |
| 敏感信息不入 URL | 令牌仅放 Header；密码仅放请求体 |
| 参数校验 | 每个接口列出类型、必填与限制；服务端统一校验 |
| 统一响应 | `code/message/data/requestId`，分页结构统一 |
| HTTP 状态码 | 200/201/400/401/403/404/409/422/429/500，与业务码一致 |
| 错误信息 | 字段级校验错误放入 `data.errors`，不泄露内部实现 |
| 分页 | 页码从 1 开始，默认 20，最大 50 |

---

## 7. 待确认事项

无。以下规则已在设计前确认：

1. 多条偏好由用户抽取时手动勾选，标签并集、排除项全部生效（R21）。
2. 账号注销后允许同一抖音账号重新授权创建新账号。
3. 首版教程素材由运营录入并直接上线，审核接口二期启用。

---

## 8. 变更记录

| 版本 | 日期 | 说明 |
| --- | --- | --- |
| V1.0 | 2026-12-05 | 完成 77 个接口设计：统一响应与错误码、鉴权与权限矩阵、共享数据模型、用户端 30 个与管理端 47 个接口、核心流程编排、需求/数据库/架构一致性检查；同步需求 V1.3 的多偏好勾选规则 |
| V1.1 | 2026-12-05 | 评审修正：补充公开分类接口 3.1.3；作者删除教程补充 OFFLINE 状态；管理端店铺补充 categoryStatus 标记；修正管理员登录错误码为 10105；明确 PUT 整体替换的必填校验 |
| V1.2 | 2026-12-05 | 确认教程封面必填（FR-U-073）与自定义描述 200 字符上限（FR-U-040），接口校验无变更；依据版本更新至需求 V1.4 |
| V1.3 | 2026-12-10 | 抖音授权登录补充用户主动提交的昵称与头像字段；明确仅同步 openid 尾号生成的默认昵称及缺失头像，不覆盖用户已修改资料 |
