-- =====================================================================
-- 项目：今天吃什么（抖音小程序 + 管理后台）
-- 文件：scripts/sql/schema.sql
-- 说明：MySQL 8.0 全新建库脚本；不含存量数据，不执行 DROP
-- 约定：UTF-8（utf8mb4）、InnoDB、自增 BIGINT 主键、时间字段按 UTC 存储
-- =====================================================================

CREATE DATABASE IF NOT EXISTS `today_eat`
  DEFAULT CHARACTER SET utf8mb4
  COLLATE utf8mb4_0900_ai_ci;

USE `today_eat`;

SET NAMES utf8mb4;

-- ---------------------------------------------------------------------
-- 1. 后台账号（A1 / A8）
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `admin_user` (
  `id`            BIGINT UNSIGNED NOT NULL AUTO_INCREMENT COMMENT '主键',
  `username`      VARCHAR(50)     NOT NULL                COMMENT '登录账号',
  `password_hash` VARCHAR(100)    NOT NULL                COMMENT '密码摘要（BCrypt）',
  `display_name`  VARCHAR(50)     NOT NULL                COMMENT '显示名称',
  `role`          TINYINT UNSIGNED NOT NULL DEFAULT 2     COMMENT '角色：1 超管，2 运营',
  `status`        TINYINT UNSIGNED NOT NULL DEFAULT 1     COMMENT '状态：1 启用，2 停用',
  `last_login_at` DATETIME        NULL                    COMMENT '最近登录时间',
  `created_at`    DATETIME        NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
  `updated_at`    DATETIME        NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT '更新时间',
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_admin_user_username` (`username`)
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4 COLLATE = utf8mb4_0900_ai_ci
  COMMENT = '后台账号';

-- ---------------------------------------------------------------------
-- 2. 用户端账号（U4）
-- 注销后：open_id 置空、昵称脱敏、头像清空、状态置 3，同一抖音账号可重新授权建新号
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `app_user` (
  `id`                  BIGINT UNSIGNED NOT NULL AUTO_INCREMENT COMMENT '主键',
  `open_id`             VARCHAR(64)     NULL                COMMENT '抖音用户唯一标识；注销后置空',
  `union_id`            VARCHAR(64)     NULL                COMMENT '抖音开放平台 union_id，预留多应用识别',
  `nickname`            VARCHAR(32)     NOT NULL            COMMENT '昵称，默认取抖音昵称',
  `avatar_code`         VARCHAR(32)     NULL                COMMENT '预设头像编码',
  `avatar_url`          VARCHAR(512)    NULL                COMMENT '头像图片地址',
  `status`              TINYINT UNSIGNED NOT NULL DEFAULT 1 COMMENT '状态：1 正常，2 已封禁，3 已注销',
  `ban_reason`          VARCHAR(255)    NULL                COMMENT '封禁原因',
  `banned_at`           DATETIME        NULL                COMMENT '封禁时间',
  `banned_by`           BIGINT UNSIGNED NULL                COMMENT '封禁操作人（后台账号）',
  `token_version`       INT UNSIGNED    NOT NULL DEFAULT 1  COMMENT '令牌版本，退出或注销时自增使旧令牌失效',
  `first_authorized_at` DATETIME        NOT NULL            COMMENT '首次授权时间',
  `last_login_at`       DATETIME        NULL                COMMENT '最近登录时间',
  `created_at`          DATETIME        NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
  `updated_at`          DATETIME        NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT '更新时间',
  `deleted_at`          DATETIME        NULL                COMMENT '注销时间',
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_app_user_open_id` (`open_id`),
  KEY `idx_app_user_union_id` (`union_id`),
  KEY `idx_app_user_status_created` (`status`, `created_at`),
  KEY `idx_app_user_banned_by` (`banned_by`),
  CONSTRAINT `app_user_ibfk_banned_by` FOREIGN KEY (`banned_by`) REFERENCES `admin_user` (`id`)
    ON DELETE SET NULL ON UPDATE RESTRICT
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4 COLLATE = utf8mb4_0900_ai_ci
  COMMENT = '用户端账号';

-- ---------------------------------------------------------------------
-- 3. 区域（S2 / U6）
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `region` (
  `id`         BIGINT UNSIGNED NOT NULL AUTO_INCREMENT COMMENT '主键',
  `name`       VARCHAR(50)     NOT NULL                COMMENT '区域名称',
  `adcode`     VARCHAR(20)     NOT NULL                COMMENT '行政区划编码（高德逆地理返回）',
  `level`      TINYINT UNSIGNED NOT NULL DEFAULT 2     COMMENT '层级：1 城市，2 区县',
  `sort_order` INT             NOT NULL DEFAULT 0      COMMENT '排序值，升序',
  `status`     TINYINT UNSIGNED NOT NULL DEFAULT 1     COMMENT '状态：1 启用，2 停用',
  `created_at` DATETIME        NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
  `updated_at` DATETIME        NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT '更新时间',
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_region_adcode` (`adcode`),
  KEY `idx_region_status_sort` (`status`, `sort_order`)
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4 COLLATE = utf8mb4_0900_ai_ci
  COMMENT = '区域';

-- ---------------------------------------------------------------------
-- 4. 店铺分类（A5）
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `shop_category` (
  `id`         BIGINT UNSIGNED NOT NULL AUTO_INCREMENT COMMENT '主键',
  `name`       VARCHAR(30)     NOT NULL                COMMENT '分类名称',
  `sort_order` INT             NOT NULL DEFAULT 0      COMMENT '排序值，升序',
  `status`     TINYINT UNSIGNED NOT NULL DEFAULT 1     COMMENT '状态：1 启用，2 停用',
  `created_at` DATETIME        NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
  `updated_at` DATETIME        NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT '更新时间',
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_shop_category_name` (`name`),
  KEY `idx_shop_category_status_sort` (`status`, `sort_order`)
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4 COLLATE = utf8mb4_0900_ai_ci
  COMMENT = '店铺分类';

-- ---------------------------------------------------------------------
-- 5. 标签词条（A5 / S1）
-- 标签只挂在菜品层，点餐菜品与制作菜品各自关联，互不共享
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `tag` (
  `id`         BIGINT UNSIGNED NOT NULL AUTO_INCREMENT COMMENT '主键',
  `name`       VARCHAR(30)     NOT NULL                COMMENT '词条名称，如 减脂、拔牙后、香菜',
  `tag_type`   TINYINT UNSIGNED NOT NULL DEFAULT 1     COMMENT '类型：1 状态/属性，2 忌口食材',
  `sort_order` INT             NOT NULL DEFAULT 0      COMMENT '排序值，升序',
  `status`     TINYINT UNSIGNED NOT NULL DEFAULT 1     COMMENT '状态：1 启用，2 停用',
  `created_at` DATETIME        NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
  `updated_at` DATETIME        NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT '更新时间',
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_tag_name` (`name`),
  KEY `idx_tag_status_sort` (`status`, `sort_order`)
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4 COLLATE = utf8mb4_0900_ai_ci
  COMMENT = '标签词条';

-- ---------------------------------------------------------------------
-- 6. 点餐菜品池（A4 / S1）
-- 逻辑删除；name_active 用于保证未删除记录的菜名唯一，删除后允许重建同名
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `dish` (
  `id`          BIGINT UNSIGNED NOT NULL AUTO_INCREMENT COMMENT '主键',
  `name`        VARCHAR(60)     NOT NULL                COMMENT '菜品名称',
  `cover_url`   VARCHAR(512)    NOT NULL                COMMENT '封面图地址',
  `status`      TINYINT UNSIGNED NOT NULL DEFAULT 1     COMMENT '状态：1 上架，2 下架',
  `deleted_at`  DATETIME        NULL                    COMMENT '逻辑删除时间，NULL 表示未删除',
  `name_active` VARCHAR(60)     GENERATED ALWAYS AS (IF(`deleted_at` IS NULL, `name`, NULL)) STORED COMMENT '未删除记录的菜名，用于唯一约束',
  `created_at`  DATETIME        NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
  `updated_at`  DATETIME        NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT '更新时间',
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_dish_name_active` (`name_active`),
  KEY `idx_dish_status` (`status`),
  KEY `idx_dish_deleted_at` (`deleted_at`)
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4 COLLATE = utf8mb4_0900_ai_ci
  COMMENT = '点餐菜品池';

-- ---------------------------------------------------------------------
-- 7. 点餐菜品-标签（A4）
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `dish_tag` (
  `id`         BIGINT UNSIGNED NOT NULL AUTO_INCREMENT COMMENT '主键',
  `dish_id`    BIGINT UNSIGNED NOT NULL                COMMENT '点餐菜品 ID',
  `tag_id`     BIGINT UNSIGNED NOT NULL                COMMENT '标签词条 ID',
  `created_at` DATETIME        NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_dish_tag_dish_tag` (`dish_id`, `tag_id`),
  KEY `idx_dish_tag_tag_id` (`tag_id`),
  CONSTRAINT `dish_tag_ibfk_dish_id` FOREIGN KEY (`dish_id`) REFERENCES `dish` (`id`)
    ON DELETE CASCADE ON UPDATE RESTRICT,
  CONSTRAINT `dish_tag_ibfk_tag_id` FOREIGN KEY (`tag_id`) REFERENCES `tag` (`id`)
    ON DELETE RESTRICT ON UPDATE RESTRICT
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4 COLLATE = utf8mb4_0900_ai_ci
  COMMENT = '点餐菜品标签关联';

-- ---------------------------------------------------------------------
-- 8. 店铺（A3）
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `shop` (
  `id`                BIGINT UNSIGNED NOT NULL AUTO_INCREMENT COMMENT '主键',
  `name`              VARCHAR(80)     NOT NULL                COMMENT '店铺名称',
  `cover_url`         VARCHAR(512)    NOT NULL                COMMENT '封面图地址',
  `category_id`       BIGINT UNSIGNED NOT NULL                COMMENT '店铺分类 ID',
  `region_id`         BIGINT UNSIGNED NOT NULL                COMMENT '所属区域 ID，由地址解析自动归属',
  `address`           VARCHAR(255)    NOT NULL                COMMENT '详细地址',
  `city`              VARCHAR(60)     NULL                    COMMENT '用户端定位城市，由上报写入，管理端按城市汇总查看',
  `poi_id`            VARCHAR(64)     NULL                    COMMENT '高德 POI 唯一标识，扫描去重',
  `longitude`         DECIMAL(10, 7)  NOT NULL                COMMENT '经度',
  `latitude`          DECIMAL(9, 7)   NOT NULL                COMMENT '纬度',
  `groupon_shop_url`  VARCHAR(1024)   NULL                    COMMENT '抖音团购店铺页链接，可选',
  `status`            TINYINT UNSIGNED NOT NULL DEFAULT 1     COMMENT '状态：1 上架，2 下架',
  `review_status`     TINYINT UNSIGNED NOT NULL DEFAULT 0     COMMENT '汇总池处理状态：0 未处理，1 已处理',
  `deleted_at`        DATETIME        NULL                    COMMENT '逻辑删除时间，NULL 表示未删除',
  `created_by`        BIGINT UNSIGNED NULL                    COMMENT '创建人（后台账号）',
  `created_at`        DATETIME        NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
  `updated_at`        DATETIME        NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT '更新时间',
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_shop_poi` (`poi_id`),
  KEY `idx_shop_category_id` (`category_id`),
  KEY `idx_shop_region_id` (`region_id`),
  KEY `idx_shop_created_by` (`created_by`),
  KEY `idx_shop_status_deleted` (`status`, `deleted_at`),
  KEY `idx_shop_name` (`name`),
  KEY `idx_shop_geo` (`latitude`, `longitude`),
  CONSTRAINT `shop_ibfk_category_id` FOREIGN KEY (`category_id`) REFERENCES `shop_category` (`id`)
    ON DELETE RESTRICT ON UPDATE RESTRICT,
  CONSTRAINT `shop_ibfk_region_id` FOREIGN KEY (`region_id`) REFERENCES `region` (`id`)
    ON DELETE RESTRICT ON UPDATE RESTRICT,
  CONSTRAINT `shop_ibfk_created_by` FOREIGN KEY (`created_by`) REFERENCES `admin_user` (`id`)
    ON DELETE SET NULL ON UPDATE RESTRICT
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4 COLLATE = utf8mb4_0900_ai_ci
  COMMENT = '店铺';

-- ---------------------------------------------------------------------
-- 9. 店铺菜品与团购链接（A3）
-- 同一店铺下同一菜品唯一；团购链接必填
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `shop_dish` (
  `id`          BIGINT UNSIGNED NOT NULL AUTO_INCREMENT COMMENT '主键',
  `shop_id`     BIGINT UNSIGNED NOT NULL                COMMENT '店铺 ID',
  `dish_id`     BIGINT UNSIGNED NOT NULL                COMMENT '点餐菜品 ID',
  `groupon_url` VARCHAR(1024)   NOT NULL                COMMENT '抖音团购链接，必填',
  `status`      TINYINT UNSIGNED NOT NULL DEFAULT 1     COMMENT '状态：1 上架，2 下架',
  `created_at`  DATETIME        NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
  `updated_at`  DATETIME        NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT '更新时间',
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_shop_dish_shop_dish` (`shop_id`, `dish_id`),
  KEY `idx_shop_dish_dish_id` (`dish_id`),
  KEY `idx_shop_dish_status` (`status`),
  CONSTRAINT `shop_dish_ibfk_shop_id` FOREIGN KEY (`shop_id`) REFERENCES `shop` (`id`)
    ON DELETE RESTRICT ON UPDATE RESTRICT,
  CONSTRAINT `shop_dish_ibfk_dish_id` FOREIGN KEY (`dish_id`) REFERENCES `dish` (`id`)
    ON DELETE RESTRICT ON UPDATE RESTRICT
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4 COLLATE = utf8mb4_0900_ai_ci
  COMMENT = '店铺菜品';

-- ---------------------------------------------------------------------
-- 10. 制作菜品池（A6 / S1 / U3）
-- 由教程菜名归入或新建，与点餐菜品池完全独立
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `cooking_dish` (
  `id`          BIGINT UNSIGNED NOT NULL AUTO_INCREMENT COMMENT '主键',
  `name`        VARCHAR(60)     NOT NULL                COMMENT '菜品名称',
  `cover_url`   VARCHAR(512)    NULL                    COMMENT '封面图地址，可由首个教程继承',
  `status`      TINYINT UNSIGNED NOT NULL DEFAULT 1     COMMENT '状态：1 正常，2 停用',
  `deleted_at`  DATETIME        NULL                    COMMENT '逻辑删除时间，NULL 表示未删除',
  `name_active` VARCHAR(60)     GENERATED ALWAYS AS (IF(`deleted_at` IS NULL, `name`, NULL)) STORED COMMENT '未删除记录的菜名，用于唯一约束',
  `created_at`  DATETIME        NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
  `updated_at`  DATETIME        NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT '更新时间',
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_cooking_dish_name_active` (`name_active`),
  KEY `idx_cooking_dish_status` (`status`),
  KEY `idx_cooking_dish_deleted_at` (`deleted_at`)
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4 COLLATE = utf8mb4_0900_ai_ci
  COMMENT = '制作菜品池';

-- ---------------------------------------------------------------------
-- 11. 制作菜品-标签（A6 / A7）
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `cooking_dish_tag` (
  `id`              BIGINT UNSIGNED NOT NULL AUTO_INCREMENT COMMENT '主键',
  `cooking_dish_id` BIGINT UNSIGNED NOT NULL                COMMENT '制作菜品 ID',
  `tag_id`          BIGINT UNSIGNED NOT NULL                COMMENT '标签词条 ID',
  `created_at`      DATETIME        NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_cooking_dish_tag_dish_tag` (`cooking_dish_id`, `tag_id`),
  KEY `idx_cooking_dish_tag_tag_id` (`tag_id`),
  CONSTRAINT `cooking_dish_tag_ibfk_cooking_dish_id` FOREIGN KEY (`cooking_dish_id`) REFERENCES `cooking_dish` (`id`)
    ON DELETE CASCADE ON UPDATE RESTRICT,
  CONSTRAINT `cooking_dish_tag_ibfk_tag_id` FOREIGN KEY (`tag_id`) REFERENCES `tag` (`id`)
    ON DELETE RESTRICT ON UPDATE RESTRICT
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4 COLLATE = utf8mb4_0900_ai_ci
  COMMENT = '制作菜品标签关联';

-- ---------------------------------------------------------------------
-- 12. 教程（A6 / A7 / U3）
-- 仅 status = 1（已通过）且未删除的教程进入浏览、搜索与做饭抽取
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `tutorial` (
  `id`               BIGINT UNSIGNED NOT NULL AUTO_INCREMENT COMMENT '主键',
  `cooking_dish_id`  BIGINT UNSIGNED NOT NULL                COMMENT '关联制作菜品 ID',
  `author_id`        BIGINT UNSIGNED NULL                    COMMENT '作者用户 ID；运营素材为空',
  `source`           TINYINT UNSIGNED NOT NULL DEFAULT 1     COMMENT '来源：1 用户发布，2 运营素材',
  `title`            VARCHAR(100)    NOT NULL                COMMENT '教程标题',
  `cover_url`        VARCHAR(512)    NOT NULL                COMMENT '封面图地址',
  `video_url`        VARCHAR(1024)   NOT NULL                COMMENT '视频播放地址（CDN）',
  `duration_seconds` INT UNSIGNED    NULL                    COMMENT '视频时长（秒），转码完成后回填',
  `status`           TINYINT UNSIGNED NOT NULL DEFAULT 0     COMMENT '状态：0 待审核，1 已通过，2 已驳回，3 已下架，4 已删除',
  `reject_reason`    VARCHAR(255)    NULL                    COMMENT '驳回原因',
  `offline_reason`   VARCHAR(255)    NULL                    COMMENT '下架原因',
  `reviewed_by`      BIGINT UNSIGNED NULL                    COMMENT '审核人（后台账号）',
  `reviewed_at`      DATETIME        NULL                    COMMENT '审核时间',
  `published_at`     DATETIME        NULL                    COMMENT '上线时间，用于信息流排序',
  `deleted_at`       DATETIME        NULL                    COMMENT '删除时间',
  `created_at`       DATETIME        NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
  `updated_at`       DATETIME        NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT '更新时间',
  PRIMARY KEY (`id`),
  KEY `idx_tutorial_cooking_dish_status` (`cooking_dish_id`, `status`),
  KEY `idx_tutorial_author_status` (`author_id`, `status`),
  KEY `idx_tutorial_status_published` (`status`, `published_at`),
  KEY `idx_tutorial_status_created` (`status`, `created_at`),
  KEY `idx_tutorial_reviewed_by` (`reviewed_by`),
  CONSTRAINT `tutorial_ibfk_cooking_dish_id` FOREIGN KEY (`cooking_dish_id`) REFERENCES `cooking_dish` (`id`)
    ON DELETE RESTRICT ON UPDATE RESTRICT,
  CONSTRAINT `tutorial_ibfk_author_id` FOREIGN KEY (`author_id`) REFERENCES `app_user` (`id`)
    ON DELETE RESTRICT ON UPDATE RESTRICT,
  CONSTRAINT `tutorial_ibfk_reviewed_by` FOREIGN KEY (`reviewed_by`) REFERENCES `admin_user` (`id`)
    ON DELETE SET NULL ON UPDATE RESTRICT
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4 COLLATE = utf8mb4_0900_ai_ci
  COMMENT = '教程';

-- ---------------------------------------------------------------------
-- 13. 用户偏好（U5）
-- 一条偏好 = 一次自然语言描述；解析结果拆到 preference_condition
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `user_preference` (
  `id`         BIGINT UNSIGNED NOT NULL AUTO_INCREMENT COMMENT '主键',
  `user_id`    BIGINT UNSIGNED NOT NULL                COMMENT '用户 ID',
  `raw_text`   VARCHAR(500)    NOT NULL                COMMENT '用户原始描述',
  `status`     TINYINT UNSIGNED NOT NULL DEFAULT 1     COMMENT '状态：1 生效，2 已删除',
  `created_at` DATETIME        NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
  `updated_at` DATETIME        NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT '更新时间',
  PRIMARY KEY (`id`),
  KEY `idx_user_preference_user_status` (`user_id`, `status`),
  CONSTRAINT `user_preference_ibfk_user_id` FOREIGN KEY (`user_id`) REFERENCES `app_user` (`id`)
    ON DELETE CASCADE ON UPDATE RESTRICT
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4 COLLATE = utf8mb4_0900_ai_ci
  COMMENT = '用户偏好';

-- ---------------------------------------------------------------------
-- 14. 偏好解析条件（U5 / U7）
-- condition_type = 1 时 tag_id 必填；= 2 时 keyword 必填（应用层校验）
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `preference_condition` (
  `id`             BIGINT UNSIGNED NOT NULL AUTO_INCREMENT COMMENT '主键',
  `preference_id`  BIGINT UNSIGNED NOT NULL                COMMENT '偏好 ID',
  `condition_type` TINYINT UNSIGNED NOT NULL               COMMENT '条件类型：1 命中标签，2 排除食材',
  `tag_id`         BIGINT UNSIGNED NULL                    COMMENT '命中的标签词条 ID',
  `keyword`        VARCHAR(50)     NULL                    COMMENT '排除的食材关键词，如 香菜',
  `created_at`     DATETIME        NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
  PRIMARY KEY (`id`),
  KEY `idx_preference_condition_preference_id` (`preference_id`),
  KEY `idx_preference_condition_tag_id` (`tag_id`),
  CONSTRAINT `preference_condition_ibfk_preference_id` FOREIGN KEY (`preference_id`) REFERENCES `user_preference` (`id`)
    ON DELETE CASCADE ON UPDATE RESTRICT,
  CONSTRAINT `preference_condition_ibfk_tag_id` FOREIGN KEY (`tag_id`) REFERENCES `tag` (`id`)
    ON DELETE RESTRICT ON UPDATE RESTRICT
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4 COLLATE = utf8mb4_0900_ai_ci
  COMMENT = '偏好解析条件';

-- ---------------------------------------------------------------------
-- 15. 浏览历史（U5）
-- 同一用户对同一对象只保留一条，重复浏览更新时间；目标对象为多态引用，不设物理外键
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `browse_history` (
  `id`          BIGINT UNSIGNED NOT NULL AUTO_INCREMENT COMMENT '主键',
  `user_id`     BIGINT UNSIGNED NOT NULL                COMMENT '用户 ID',
  `target_type` TINYINT UNSIGNED NOT NULL               COMMENT '对象类型：1 店铺，2 教程',
  `target_id`   BIGINT UNSIGNED NOT NULL                COMMENT '对象 ID，由应用层保证存在性',
  `viewed_at`   DATETIME(3)     NOT NULL DEFAULT CURRENT_TIMESTAMP(3) COMMENT '最近浏览时间',
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_browse_history_user_target` (`user_id`, `target_type`, `target_id`),
  KEY `idx_browse_history_user_viewed` (`user_id`, `viewed_at`),
  CONSTRAINT `browse_history_ibfk_user_id` FOREIGN KEY (`user_id`) REFERENCES `app_user` (`id`)
    ON DELETE CASCADE ON UPDATE RESTRICT
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4 COLLATE = utf8mb4_0900_ai_ci
  COMMENT = '浏览历史';

-- ---------------------------------------------------------------------
-- 16. 操作日志（A9）
-- 只增不改；admin_name 存快照，账号停用或删除后仍可追溯
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `operation_log` (
  `id`          BIGINT UNSIGNED NOT NULL AUTO_INCREMENT COMMENT '主键',
  `admin_id`    BIGINT UNSIGNED NULL                    COMMENT '操作人（后台账号），删除后置空',
  `admin_name`  VARCHAR(50)     NOT NULL                COMMENT '操作人账号快照',
  `module`      VARCHAR(32)     NOT NULL                COMMENT '业务模块：user / shop / dish / tag / tutorial / review / account 等',
  `action`      VARCHAR(32)     NOT NULL                COMMENT '动作：login / create / update / online / offline / delete / ban / unban / approve / reject',
  `target_type` VARCHAR(32)     NULL                    COMMENT '对象类型',
  `target_id`   BIGINT UNSIGNED NULL                    COMMENT '对象 ID',
  `result`      TINYINT UNSIGNED NOT NULL DEFAULT 1     COMMENT '结果：1 成功，2 失败',
  `detail`      JSON            NULL                    COMMENT '变更详情等结构化信息',
  `ip`          VARCHAR(45)     NULL                    COMMENT '操作来源 IP',
  `created_at`  DATETIME        NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '操作时间',
  PRIMARY KEY (`id`),
  KEY `idx_operation_log_created_at` (`created_at`),
  KEY `idx_operation_log_admin_id` (`admin_id`),
  KEY `idx_operation_log_module_action` (`module`, `action`),
  CONSTRAINT `operation_log_ibfk_admin_id` FOREIGN KEY (`admin_id`) REFERENCES `admin_user` (`id`)
    ON DELETE SET NULL ON UPDATE RESTRICT
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4 COLLATE = utf8mb4_0900_ai_ci
  COMMENT = '操作日志';

-- ---------------------------------------------------------------------
-- 17. 店铺菜品-标签（A3）
-- 按“店铺 + 菜品”粒度打标，与点餐菜品标签互不影响
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `shop_dish_tag` (
  `id`           BIGINT UNSIGNED NOT NULL AUTO_INCREMENT COMMENT '主键',
  `shop_dish_id` BIGINT UNSIGNED NOT NULL                COMMENT '店铺菜品 ID',
  `tag_id`       BIGINT UNSIGNED NOT NULL                COMMENT '标签词条 ID',
  `created_at`   DATETIME        NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_shop_dish_tag_shop_dish_tag` (`shop_dish_id`, `tag_id`),
  KEY `idx_shop_dish_tag_tag_id` (`tag_id`),
  CONSTRAINT `shop_dish_tag_ibfk_shop_dish_id` FOREIGN KEY (`shop_dish_id`) REFERENCES `shop_dish` (`id`)
    ON DELETE CASCADE ON UPDATE RESTRICT,
  CONSTRAINT `shop_dish_tag_ibfk_tag_id` FOREIGN KEY (`tag_id`) REFERENCES `tag` (`id`)
    ON DELETE RESTRICT ON UPDATE RESTRICT
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4 COLLATE = utf8mb4_0900_ai_ci
  COMMENT = '店铺菜品标签关联';

-- ---------------------------------------------------------------------
-- 18. 自定义卡池店铺（U1）
-- 用户私有的自定义店铺，仅参与该用户的点餐抽取，不进入管理端店铺汇总池
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `custom_shop` (
  `id`         BIGINT UNSIGNED NOT NULL AUTO_INCREMENT COMMENT '主键',
  `user_id`    BIGINT UNSIGNED NOT NULL                COMMENT '所属用户 ID',
  `name`       VARCHAR(100)    NOT NULL                COMMENT '自定义店铺名称',
  `address`    VARCHAR(255)    NULL                    COMMENT '地址',
  `remark`     VARCHAR(255)    NULL                    COMMENT '备注',
  `deleted_at` DATETIME        NULL                    COMMENT '逻辑删除时间，NULL 表示未删除',
  `created_at` DATETIME        NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
  `updated_at` DATETIME        NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT '更新时间',
  PRIMARY KEY (`id`),
  KEY `idx_custom_shop_user_id` (`user_id`),
  CONSTRAINT `custom_shop_ibfk_user_id` FOREIGN KEY (`user_id`) REFERENCES `app_user` (`id`)
    ON DELETE CASCADE ON UPDATE RESTRICT
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4 COLLATE = utf8mb4_0900_ai_ci
  COMMENT = '自定义卡池店铺';