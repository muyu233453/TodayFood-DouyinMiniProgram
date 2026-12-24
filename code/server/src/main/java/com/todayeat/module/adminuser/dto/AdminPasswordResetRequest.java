package com.todayeat.module.adminuser.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import lombok.Data;

/**
 * 重置后台账号密码请求。
 */
@Data
public class AdminPasswordResetRequest {

    @NotBlank(message = "请输入新密码")
    @Pattern(regexp = "^(?=.*[A-Za-z])(?=.*\\d).{8,32}$", message = "密码需为 8-32 位且同时包含字母和数字")
    private String password;
}