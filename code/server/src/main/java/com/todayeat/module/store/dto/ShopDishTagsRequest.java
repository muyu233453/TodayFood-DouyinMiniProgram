package com.todayeat.module.store.dto;

import jakarta.validation.constraints.NotNull;
import lombok.Data;

import java.util.List;

/**
 * 店铺菜品标签设置请求，提交后覆盖原有标签。
 */
@Data
public class ShopDishTagsRequest {

    @NotNull(message = "请提交标签列表")
    private List<Long> tagIds;
}