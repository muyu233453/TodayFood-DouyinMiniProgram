package com.todayeat.module.nearby.dto;

import com.todayeat.module.store.entity.Shop;

import java.math.BigDecimal;

/**
 * 用户端附近店铺列表项。
 */
public record NearbyShopVO(
        Long id,
        String name,
        String coverUrl,
        String address,
        BigDecimal longitude,
        BigDecimal latitude,
        Integer distanceMeters,
        String grouponShopUrl
) {

    public static NearbyShopVO from(Shop shop, Integer distanceMeters) {
        return new NearbyShopVO(
                shop.getId(),
                shop.getName(),
                shop.getCoverUrl(),
                shop.getAddress(),
                shop.getLongitude(),
                shop.getLatitude(),
                distanceMeters,
                shop.getGrouponShopUrl()
        );
    }
}