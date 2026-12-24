package com.todayeat.module.account.dto;

/**
 * 用户端登录请求。
 * <p>已配置抖音 AppID/AppSecret 时传 code 走真实 code2session 登录；
 * 未配置时传 openId（为空则用开发默认账号）走开发登录。
 * 用户在客户端主动授权资料时，可选提交抖音昵称与头像。</p>
 */
public record AppLoginRequest(String code, String openId, String nickname, String avatarUrl) {
}
