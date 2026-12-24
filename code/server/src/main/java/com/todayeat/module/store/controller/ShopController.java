package com.todayeat.module.store.controller;

import com.todayeat.common.api.ApiResponse;
import com.todayeat.common.api.PageResult;
import com.todayeat.module.store.dto.ShopDishCreateRequest;
import com.todayeat.module.store.dto.ShopDishVO;
import com.todayeat.module.store.dto.ShopReviewStatusRequest;
import com.todayeat.module.store.dto.ShopSaveRequest;
import com.todayeat.module.store.dto.ShopStatusRequest;
import com.todayeat.module.store.dto.ShopVO;
import com.todayeat.module.store.service.ShopService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

/**
 * 店铺管理接口（A3）。
 */
@RestController
@RequestMapping("/api/admin/shops")
@RequiredArgsConstructor
public class ShopController {

    private final ShopService shopService;

    @GetMapping
    public ApiResponse<PageResult<ShopVO>> page(
            @RequestParam(defaultValue = "1") long page,
            @RequestParam(defaultValue = "20") long pageSize,
            @RequestParam(required = false) String keyword,
            @RequestParam(required = false) Integer status,
            @RequestParam(required = false) String city,
            @RequestParam(required = false) Integer reviewStatus) {
        return ApiResponse.ok(shopService.page(page, pageSize, keyword, status, city, reviewStatus));
    }

    @PostMapping
    public ApiResponse<ShopVO> create(@Valid @RequestBody ShopSaveRequest request) {
        return ApiResponse.ok(shopService.create(request));
    }

    @PutMapping("/{id}")
    public ApiResponse<ShopVO> update(@PathVariable Long id, @Valid @RequestBody ShopSaveRequest request) {
        return ApiResponse.ok(shopService.update(id, request));
    }

    @PutMapping("/{id}/status")
    public ApiResponse<Void> updateStatus(@PathVariable Long id, @Valid @RequestBody ShopStatusRequest request) {
        shopService.updateStatus(id, request.getStatus());
        return ApiResponse.ok();
    }

    @DeleteMapping("/{id}")
    public ApiResponse<Void> delete(@PathVariable Long id) {
        shopService.delete(id);
        return ApiResponse.ok();
    }

    @PutMapping("/{id}/review-status")
    public ApiResponse<Void> updateReviewStatus(@PathVariable Long id,
                                                @Valid @RequestBody ShopReviewStatusRequest request) {
        shopService.updateReviewStatus(id, request.getReviewStatus());
        return ApiResponse.ok();
    }

    @GetMapping("/{shopId}/dishes")
    public ApiResponse<PageResult<ShopDishVO>> pageDishes(
            @PathVariable Long shopId,
            @RequestParam(defaultValue = "1") long page,
            @RequestParam(defaultValue = "20") long pageSize) {
        return ApiResponse.ok(shopService.pageDishes(shopId, page, pageSize));
    }

    @PostMapping("/{shopId}/dishes")
    public ApiResponse<ShopDishVO> addDish(@PathVariable Long shopId,
                                           @Valid @RequestBody ShopDishCreateRequest request) {
        return ApiResponse.ok(shopService.addDish(shopId, request));
    }
}