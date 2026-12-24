package com.todayeat.module.account.entity;

import com.baomidou.mybatisplus.annotation.IdType;
import com.baomidou.mybatisplus.annotation.TableId;
import com.baomidou.mybatisplus.annotation.TableName;
import lombok.Data;

import java.time.LocalDateTime;

/**
 * 用户端账号。
 */
@Data
@TableName("app_user")
public class AppUser {

    @TableId(type = IdType.AUTO)
    private Long id;

    /** 抖音用户唯一标识；注销后置空 */
    private String openId;

    /** 抖音开放平台 union_id */
    private String unionId;

    private String nickname;

    /** 预设头像编码 */
    private String avatarCode;

    private String avatarUrl;

    /** 状态：1 正常，2 已封禁，3 已注销 */
    private Integer status;

    private String banReason;

    private LocalDateTime bannedAt;

    /** 封禁操作人（后台账号 ID） */
    private Long bannedBy;

    /** 令牌版本，退出或注销时自增使旧令牌失效 */
    private Integer tokenVersion;

    private LocalDateTime firstAuthorizedAt;

    private LocalDateTime lastLoginAt;

    private LocalDateTime createdAt;

    private LocalDateTime updatedAt;

    private LocalDateTime deletedAt;
}