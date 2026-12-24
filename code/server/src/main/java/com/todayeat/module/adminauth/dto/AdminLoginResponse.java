package com.todayeat.module.adminauth.dto;

import lombok.AllArgsConstructor;
import lombok.Getter;

/**
 * 后台登录响应。
 */
@Getter
@AllArgsConstructor
public class AdminLoginResponse {

    /** 后台账号 ID */
    private final Long id;

    /** 后台访问令牌 */
    private final String token;

    /** 显示名称 */
    private final String displayName;

    /** 角色：1 超管，2 运营 */
    private final Integer role;
}