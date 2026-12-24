package com.todayeat.module.useradmin.controller;

import com.todayeat.common.api.ApiResponse;
import com.todayeat.common.api.PageResult;
import com.todayeat.module.useradmin.dto.AppUserVO;
import com.todayeat.module.useradmin.dto.UserBanRequest;
import com.todayeat.module.useradmin.service.UserAdminService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

/**
 * 用户管理接口（A2）。
 */
@RestController
@RequestMapping("/api/admin/users")
@RequiredArgsConstructor
public class UserAdminController {

    private final UserAdminService userAdminService;

    @GetMapping
    public ApiResponse<PageResult<AppUserVO>> page(
            @RequestParam(defaultValue = "1") long page,
            @RequestParam(defaultValue = "20") long pageSize,
            @RequestParam(required = false) String keyword,
            @RequestParam(required = false) Integer status) {
        return ApiResponse.ok(userAdminService.page(page, pageSize, keyword, status));
    }

    @PutMapping("/{id}/ban")
    public ApiResponse<Void> ban(@PathVariable Long id, @Valid @RequestBody UserBanRequest request) {
        userAdminService.ban(id, request.getReason());
        return ApiResponse.ok();
    }

    @PutMapping("/{id}/unban")
    public ApiResponse<Void> unban(@PathVariable Long id) {
        userAdminService.unban(id);
        return ApiResponse.ok();
    }
}