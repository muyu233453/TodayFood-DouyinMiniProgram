package com.todayeat.module.store.dto;

import com.todayeat.module.store.entity.Shop;

import java.math.BigDecimal;
import java.time.LocalDateTime;

/**
 * 店铺列表项。
 */
public record ShopVO(
        Long id,
        String name,
        String coverUrl,
        Long categoryId,
        String categoryName,
        Long regionId,
        String regionName,
        String address,
        String city,
        BigDecimal longitude,
        BigDecimal latitude,
        String grouponShopUrl,
        Integer status,
        Integer reviewStatus,
        long dishCount,
        LocalDateTime createdAt,
        LocalDateTime updatedAt
) {

    public static ShopVO from(Shop shop, String categoryName, String regionName, long dishCount) {
        return new ShopVO(
                shop.getId(),
                shop.getName(),
                shop.getCoverUrl(),
                shop.getCategoryId(),
                categoryName,
                shop.getRegionId(),
                regionName,
                shop.getAddress(),
                shop.getCity(),
                shop.getLongitude(),
                shop.getLatitude(),
                shop.getGrouponShopUrl(),
                shop.getStatus(),
                shop.getReviewStatus(),
                dishCount,
                shop.getCreatedAt(),
                shop.getUpdatedAt()
        );
    }
}