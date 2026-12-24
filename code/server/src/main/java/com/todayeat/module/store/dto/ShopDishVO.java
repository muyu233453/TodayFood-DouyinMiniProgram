package com.todayeat.module.store.dto;

import com.todayeat.module.basedata.dto.TagVO;
import com.todayeat.module.store.entity.ShopDish;

import java.time.LocalDateTime;
import java.util.List;

/**
 * 店铺菜品列表项，包含该店铺菜品级标签。
 */
public record ShopDishVO(
        Long id,
        Long shopId,
        Long dishId,
        String dishName,
        String dishCoverUrl,
        String grouponUrl,
        Integer status,
        List<TagVO> tags,
        LocalDateTime createdAt,
        LocalDateTime updatedAt
) {

    public static ShopDishVO from(ShopDish shopDish, String dishName, String dishCoverUrl) {
        return from(shopDish, dishName, dishCoverUrl, List.of());
    }

    public static ShopDishVO from(ShopDish shopDish, String dishName, String dishCoverUrl, List<TagVO> tags) {
        return new ShopDishVO(
                shopDish.getId(),
                shopDish.getShopId(),
                shopDish.getDishId(),
                dishName,
                dishCoverUrl,
                shopDish.getGrouponUrl(),
                shopDish.getStatus(),
                tags,
                shopDish.getCreatedAt(),
                shopDish.getUpdatedAt()
        );
    }
}