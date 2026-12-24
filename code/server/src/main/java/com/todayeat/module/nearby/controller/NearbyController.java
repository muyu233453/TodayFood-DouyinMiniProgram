package com.todayeat.module.nearby.controller;

import com.todayeat.common.api.ApiResponse;
import com.todayeat.module.nearby.dto.NearbyShopVO;
import com.todayeat.module.nearby.dto.ScanResult;
import com.todayeat.module.nearby.service.NearbyService;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.math.BigDecimal;
import java.util.List;

/**
 * 附近店铺接口（U1 支撑）：定位后扫描与按距离查询。
 */
@RestController
@RequestMapping("/api/app/shops")
@RequiredArgsConstructor
public class NearbyController {

    private final NearbyService nearbyService;

    /** 扫描周边餐饮并写入汇总池 */
    @PostMapping("/scan")
    public ApiResponse<ScanResult> scan(@RequestParam BigDecimal longitude,
                                        @RequestParam BigDecimal latitude,
                                        @RequestParam(required = false) Integer radiusKm) {
        return ApiResponse.ok(nearbyService.scan(longitude, latitude, radiusKm));
    }

    /** 读取汇总池中附近上架店铺 */
    @GetMapping("/nearby")
    public ApiResponse<List<NearbyShopVO>> nearby(@RequestParam BigDecimal longitude,
                                                  @RequestParam BigDecimal latitude,
                                                  @RequestParam(required = false) Integer radiusKm) {
        return ApiResponse.ok(nearbyService.nearby(longitude, latitude, radiusKm));
    }
}