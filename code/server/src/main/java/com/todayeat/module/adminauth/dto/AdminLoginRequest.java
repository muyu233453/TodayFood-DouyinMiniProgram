package com.todayeat.module.adminauth.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.Data;

/**
 * 后台登录请求。
 */
@Data
public class AdminLoginRequest {

    @NotBlank(message = "请输入账号")
    @Size(max = 50, message = "账号长度不能超过 50 个字符")
    private String username;

    @NotBlank(message = "请输入密码")
    @Size(max = 64, message = "密码长度不能超过 64 个字符")
    private String password;
}