package com.todayeat.module.dish.dto;

import com.todayeat.module.dish.entity.Dish;

import java.time.LocalDateTime;
import java.util.List;

/**
 * 点单菜品列表项。
 */
public record DishVO(
        Long id,
        String name,
        String coverUrl,
        Integer status,
        long shopCount,
        List<String> shopNames,
        LocalDateTime createdAt,
        LocalDateTime updatedAt
) {

    public static DishVO from(Dish dish, long shopCount, List<String> shopNames) {
        return new DishVO(
                dish.getId(),
                dish.getName(),
                dish.getCoverUrl(),
                dish.getStatus(),
                shopCount,
                shopNames,
                dish.getCreatedAt(),
                dish.getUpdatedAt()
        );
    }
}