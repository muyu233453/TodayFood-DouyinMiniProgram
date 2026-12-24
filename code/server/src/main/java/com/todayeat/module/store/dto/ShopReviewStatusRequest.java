package com.todayeat.module.store.dto;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import lombok.Data;

/**
 * 店铺汇总池处理状态请求：0 未处理，1 已处理。
 */
@Data
public class ShopReviewStatusRequest {

    @NotNull(message = "请选择处理状态")
    @Min(value = 0, message = "处理状态不合法")
    @Max(value = 1, message = "处理状态不合法")
    private Integer reviewStatus;
}