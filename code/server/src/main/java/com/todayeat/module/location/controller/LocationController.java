package com.todayeat.module.location.controller;

import com.todayeat.common.api.ApiResponse;
import com.todayeat.module.location.dto.LocationVO;
import com.todayeat.module.location.service.LocationService;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.math.BigDecimal;

/**
 * 小程序定位接口。
 */
@RestController
@RequestMapping("/api/app/location")
@RequiredArgsConstructor
public class LocationController {

    private final LocationService locationService;

    @GetMapping("/reverse")
    public ApiResponse<LocationVO> reverse(@RequestParam BigDecimal longitude,
                                           @RequestParam BigDecimal latitude) {
        return ApiResponse.ok(locationService.reverse(longitude, latitude));
    }
}