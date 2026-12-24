package com.todayeat.security;

/**
 * 登录用户上下文，作为 SecurityContext 的 principal。
 *
 * @param id   用户 ID（小程序用户或后台账号）
 * @param type 身份类型：USER（小程序用户）/ ADMIN（后台账号）
 */
public record LoginUser(Long id, String type) {

    public static final String TYPE_USER = "USER";
    public static final String TYPE_ADMIN = "ADMIN";

    public boolean isAdmin() {
        return TYPE_ADMIN.equals(type);
    }
}