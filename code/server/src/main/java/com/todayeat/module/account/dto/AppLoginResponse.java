package com.todayeat.module.account.dto;

/**
 * 用户端登录响应。
 */
public record AppLoginResponse(Long userId, String token, String nickname,
                               String avatarUrl, String avatarCode) {
}
