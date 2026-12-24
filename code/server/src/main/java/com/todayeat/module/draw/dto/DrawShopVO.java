package com.todayeat.module.draw.dto;

import com.todayeat.module.customshop.entity.CustomShop;
import com.todayeat.module.nearby.dto.NearbyShopVO;

/**
 * 抽取结果店铺：统一承载附近扫描店铺与用户自定义店铺。
 */
public record DrawShopVO(
        Long id,
        String name,
        String coverUrl,
        String address,
        Integer distanceMeters,
        String grouponShopUrl,
        String source,
        String remark
) {

    public static DrawShopVO fromNearby(NearbyShopVO shop) {
        return new DrawShopVO(
                shop.id(),
                shop.name(),
                shop.coverUrl(),
                shop.address(),
                shop.distanceMeters(),
                shop.grouponShopUrl(),
                "nearby",
                null
        );
    }

    public static DrawShopVO fromCustom(CustomShop shop) {
        return new DrawShopVO(
                shop.getId(),
                shop.getName(),
                null,
                shop.getAddress(),
                null,
                null,
                "custom",
                shop.getRemark()
        );
    }
}