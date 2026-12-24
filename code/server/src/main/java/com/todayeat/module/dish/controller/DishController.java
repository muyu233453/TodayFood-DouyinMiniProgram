package com.todayeat.module.dish.controller;

import com.todayeat.common.api.ApiResponse;
import com.todayeat.common.api.PageResult;
import com.todayeat.module.dish.dto.DishCreateRequest;
import com.todayeat.module.dish.dto.DishSaveRequest;
import com.todayeat.module.dish.dto.DishStatusRequest;
import com.todayeat.module.dish.dto.DishVO;
import com.todayeat.module.dish.service.DishService;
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
 * 点单菜品库接口（A4）。
 */
@RestController
@RequestMapping("/api/admin/dishes")
@RequiredArgsConstructor
public class DishController {

    private final DishService dishService;

    @GetMapping
    public ApiResponse<PageResult<DishVO>> page(
            @RequestParam(defaultValue = "1") long page,
            @RequestParam(defaultValue = "20") long pageSize,
            @RequestParam(required = false) String keyword,
            @RequestParam(required = false) Integer status) {
        return ApiResponse.ok(dishService.page(page, pageSize, keyword, status));
    }

    @PostMapping
    public ApiResponse<DishVO> create(@Valid @RequestBody DishCreateRequest request) {
        return ApiResponse.ok(dishService.create(request));
    }

    @PutMapping("/{id}")
    public ApiResponse<DishVO> update(@PathVariable Long id, @Valid @RequestBody DishSaveRequest request) {
        return ApiResponse.ok(dishService.update(id, request));
    }

    @PutMapping("/{id}/status")
    public ApiResponse<Void> updateStatus(@PathVariable Long id, @Valid @RequestBody DishStatusRequest request) {
        dishService.updateStatus(id, request.getStatus());
        return ApiResponse.ok();
    }

    @DeleteMapping("/{id}")
    public ApiResponse<Void> delete(@PathVariable Long id) {
        dishService.delete(id);
        return ApiResponse.ok();
    }
}