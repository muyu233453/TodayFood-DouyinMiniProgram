package com.todayeat.module.adminuser.dto;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import lombok.Data;

/**
 * 后台账号状态变更请求。
 */
@Data
public class AdminUserStatusRequest {

    /** 1 启用，2 停用 */
    @NotNull(message = "请选择状态")
    @Min(value = 1, message = "状态不合法")
    @Max(value = 2, message = "状态不合法")
    private Integer status;
}