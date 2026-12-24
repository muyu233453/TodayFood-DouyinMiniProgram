package com.todayeat.module.store.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import lombok.Data;

/**
 * 店铺添加菜品请求。
 */
@Data
public class ShopDishCreateRequest {

    @NotNull(message = "请选择菜品")
    private Long dishId;

    @NotBlank(message = "请填写团购链接")
    @Size(max = 1024, message = "团购链接过长")
    @Pattern(regexp = "^https?://.+", message = "团购链接格式不正确")
    private String grouponUrl;
}