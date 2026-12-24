package com.todayeat.module.customshop.dto;

import com.todayeat.module.customshop.entity.CustomShop;

import java.time.LocalDateTime;

/**
 * 自定义卡池店铺展示项。
 */
public record CustomShopVO(
        Long id,
        String name,
        String address,
        String remark,
        LocalDateTime createdAt
) {

    public static CustomShopVO from(CustomShop shop) {
        return new CustomShopVO(
                shop.getId(),
                shop.getName(),
                shop.getAddress(),
                shop.getRemark(),
                shop.getCreatedAt()
        );
    }
}