package com.todayeat.module.dish.dto;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import lombok.Data;

/**
 * 菜品状态变更请求。
 */
@Data
public class DishStatusRequest {

    @NotNull(message = "请选择状态")
    @Min(value = 1, message = "状态不合法")
    @Max(value = 2, message = "状态不合法")
    private Integer status;
}