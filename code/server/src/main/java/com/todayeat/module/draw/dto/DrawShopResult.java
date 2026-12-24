package com.todayeat.module.draw.dto;

/**
 * 点餐抽取结果：随机抽中一个店铺（附近扫描店铺或用户自定义店铺）。
 */
public record DrawShopResult(
        DrawShopVO shop,
        int totalShops,
        String emptyReason,
        String explanation
) {
}