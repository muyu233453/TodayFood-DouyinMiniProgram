package com.todayeat.module.draw.controller;

import com.todayeat.common.api.ApiResponse;
import com.todayeat.module.draw.dto.CookDrawResult;
import com.todayeat.module.draw.dto.DrawShopResult;
import com.todayeat.module.draw.service.DrawService;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.math.BigDecimal;

/**
 * 抽取接口（U1）：点餐抽取一个附近店铺。
 */
@RestController
@RequestMapping("/api/app/draw")
@RequiredArgsConstructor
public class DrawController {

    private final DrawService drawService;

    @PostMapping("/shop")
    public ApiResponse<DrawShopResult> drawShop(@RequestParam BigDecimal longitude,
                                                @RequestParam BigDecimal latitude,
                                                @RequestParam(required = false) Integer radiusKm,
                                                @RequestParam(required = false) String condition) {
        return ApiResponse.ok(drawService.drawShop(longitude, latitude, radiusKm, condition));
    }

    @PostMapping("/cook")
    public ApiResponse<CookDrawResult> drawCook(@RequestParam(required = false) String condition) {
        return ApiResponse.ok(drawService.drawCook(condition));
    }
}