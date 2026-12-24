package com.todayeat.module.adminuser.dto;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import lombok.Data;

/**
 * 编辑后台账号请求（账号不可修改）。
 */
@Data
public class AdminUserUpdateRequest {

    @NotBlank(message = "请输入显示名称")
    @Size(max = 50, message = "显示名称不能超过 50 个字符")
    private String displayName;

    @NotNull(message = "请选择角色")
    @Min(value = 1, message = "角色不合法")
    @Max(value = 2, message = "角色不合法")
    private Integer role;
}