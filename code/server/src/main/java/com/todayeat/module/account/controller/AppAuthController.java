package com.todayeat.module.account.controller;

import com.todayeat.common.api.ApiResponse;
import com.todayeat.module.account.dto.AppLoginRequest;
import com.todayeat.module.account.dto.AppLoginResponse;
import com.todayeat.module.account.service.AppAuthService;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/**
 * 用户端登录接口。
 */
@RestController
@RequestMapping("/api/app/auth")
@RequiredArgsConstructor
public class AppAuthController {

    private final AppAuthService appAuthService;

    @PostMapping("/login")
    public ApiResponse<AppLoginResponse> login(@RequestBody(required = false) AppLoginRequest request) {
        return ApiResponse.ok(appAuthService.login(request));
    }
}