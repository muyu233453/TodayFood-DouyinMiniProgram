package com.todayeat.module.store.dto;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import lombok.Data;

/**
 * 店铺状态变更请求。
 */
@Data
public class ShopStatusRequest {

    @NotNull(message = "请选择状态")
    @Min(value = 1, message = "状态不合法")
    @Max(value = 2, message = "状态不合法")
    private Integer status;
}