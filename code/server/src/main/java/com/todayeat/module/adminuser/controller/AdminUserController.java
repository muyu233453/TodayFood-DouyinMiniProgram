package com.todayeat.module.adminuser.controller;

import com.todayeat.common.api.ApiResponse;
import com.todayeat.common.api.PageResult;
import com.todayeat.module.adminuser.dto.AdminPasswordResetRequest;
import com.todayeat.module.adminuser.dto.AdminUserCreateRequest;
import com.todayeat.module.adminuser.dto.AdminUserStatusRequest;
import com.todayeat.module.adminuser.dto.AdminUserUpdateRequest;
import com.todayeat.module.adminuser.dto.AdminUserVO;
import com.todayeat.module.adminuser.service.AdminUserService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

/**
 * 后台账号管理接口（A8）。
 */
@RestController
@RequestMapping("/api/admin/admin-users")
@RequiredArgsConstructor
public class AdminUserController {

    private final AdminUserService adminUserService;

    @GetMapping
    public ApiResponse<PageResult<AdminUserVO>> page(
            @RequestParam(defaultValue = "1") long page,
            @RequestParam(defaultValue = "20") long pageSize,
            @RequestParam(required = false) String keyword,
            @RequestParam(required = false) Integer status) {
        return ApiResponse.ok(adminUserService.page(page, pageSize, keyword, status));
    }

    @PostMapping
    public ApiResponse<AdminUserVO> create(@Valid @RequestBody AdminUserCreateRequest request) {
        return ApiResponse.ok(adminUserService.create(request));
    }

    @PutMapping("/{id}")
    public ApiResponse<AdminUserVO> update(@PathVariable Long id,
                                           @Valid @RequestBody AdminUserUpdateRequest request) {
        return ApiResponse.ok(adminUserService.update(id, request));
    }

    @PutMapping("/{id}/status")
    public ApiResponse<Void> updateStatus(@PathVariable Long id,
                                          @Valid @RequestBody AdminUserStatusRequest request) {
        adminUserService.updateStatus(id, request.getStatus());
        return ApiResponse.ok();
    }

    @PutMapping("/{id}/password")
    public ApiResponse<Void> resetPassword(@PathVariable Long id,
                                           @Valid @RequestBody AdminPasswordResetRequest request) {
        adminUserService.resetPassword(id, request);
        return ApiResponse.ok();
    }
}