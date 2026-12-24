package com.todayeat.module.adminuser.dto;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import lombok.Data;

/**
 * 新增后台账号请求。
 */
@Data
public class AdminUserCreateRequest {

    @NotBlank(message = "请输入账号")
    @Pattern(regexp = "^[A-Za-z0-9_]{3,50}$", message = "账号需为 3-50 位字母、数字或下划线")
    private String username;

    @NotBlank(message = "请输入初始密码")
    @Pattern(regexp = "^(?=.*[A-Za-z])(?=.*\\d).{8,32}$", message = "密码需为 8-32 位且同时包含字母和数字")
    private String password;

    @NotBlank(message = "请输入显示名称")
    @Size(max = 50, message = "显示名称不能超过 50 个字符")
    private String displayName;

    @NotNull(message = "请选择角色")
    @Min(value = 1, message = "角色不合法")
    @Max(value = 2, message = "角色不合法")
    private Integer role;
}