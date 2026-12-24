package com.todayeat.module.customshop.controller;

import com.todayeat.common.api.ApiResponse;
import com.todayeat.common.security.SecurityUtils;
import com.todayeat.module.customshop.dto.CustomShopSaveRequest;
import com.todayeat.module.customshop.dto.CustomShopVO;
import com.todayeat.module.customshop.service.CustomShopService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

/**
 * 自定义卡池接口：需用户登录，操作当前登录用户自己的卡池。
 */
@RestController
@RequestMapping("/api/app/custom-shops")
@RequiredArgsConstructor
@PreAuthorize("hasRole('USER')")
public class CustomShopController {

    private final CustomShopService customShopService;

    @GetMapping
    public ApiResponse<List<CustomShopVO>> list() {
        return ApiResponse.ok(customShopService.list(SecurityUtils.currentUserId()));
    }

    @PostMapping
    public ApiResponse<CustomShopVO> create(@Valid @RequestBody CustomShopSaveRequest request) {
        return ApiResponse.ok(customShopService.create(SecurityUtils.currentUserId(), request));
    }

    @DeleteMapping("/{id}")
    public ApiResponse<Void> delete(@PathVariable Long id) {
        customShopService.delete(SecurityUtils.currentUserId(), id);
        return ApiResponse.ok(null);
    }
}