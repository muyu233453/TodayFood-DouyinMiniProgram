package com.todayeat.module.nearby.dto;

import java.util.List;

/**
 * 附近店铺扫描结果。
 */
public record ScanResult(
        int scannedCount,
        List<NearbyShopVO> shops
) {
}