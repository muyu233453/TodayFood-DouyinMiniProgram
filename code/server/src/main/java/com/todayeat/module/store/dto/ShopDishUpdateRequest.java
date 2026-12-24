package com.todayeat.module.store.dto;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import lombok.Data;

/**
 * 编辑店铺菜品请求：链接与状态至少提交一项。
 */
@Data
public class ShopDishUpdateRequest {

    @Size(max = 1024, message = "团购链接过长")
    @Pattern(regexp = "^$|^https?://.+", message = "团购链接格式不正确")
    private String grouponUrl;

    @Min(value = 1, message = "状态不合法")
    @Max(value = 2, message = "状态不合法")
    private Integer status;
}