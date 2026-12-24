package com.todayeat.module.adminauth.service;

import com.baomidou.mybatisplus.core.toolkit.Wrappers;
import com.todayeat.common.error.BusinessException;
import com.todayeat.common.error.ErrorCode;
import com.todayeat.module.adminauth.dto.AdminLoginRequest;
import com.todayeat.module.adminauth.dto.AdminLoginResponse;
import com.todayeat.module.adminauth.entity.AdminUser;
import com.todayeat.module.adminauth.repository.AdminUserMapper;
import com.todayeat.module.auditlog.service.OperationLogService;
import com.todayeat.security.JwtTokenService;
import lombok.RequiredArgsConstructor;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.util.Map;

/**
 * 后台登录：账号密码校验、登录时间更新、签发后台令牌。
 */
@Service
@RequiredArgsConstructor
public class AdminAuthService {

    private static final int STATUS_ENABLED = 1;

    private final AdminUserMapper adminUserMapper;
    private final PasswordEncoder passwordEncoder;
    private final JwtTokenService jwtTokenService;
    private final OperationLogService operationLogService;

    public AdminLoginResponse login(AdminLoginRequest request) {
        AdminUser user = adminUserMapper.selectOne(Wrappers.<AdminUser>lambdaQuery()
                .eq(AdminUser::getUsername, request.getUsername().trim()));

        if (user == null || !passwordEncoder.matches(request.getPassword(), user.getPasswordHash())) {
            throw new BusinessException(ErrorCode.UNAUTHORIZED, "账号或密码错误");
        }
        if (!Integer.valueOf(STATUS_ENABLED).equals(user.getStatus())) {
            throw new BusinessException(ErrorCode.FORBIDDEN, "账号已停用，请联系超级管理员");
        }

        adminUserMapper.update(null, Wrappers.<AdminUser>lambdaUpdate()
                .eq(AdminUser::getId, user.getId())
                .set(AdminUser::getLastLoginAt, LocalDateTime.now()));

        String token = jwtTokenService.issueAdminToken(user.getId());
        operationLogService.recordFor(user.getId(), user.getDisplayName(), "auth", "login", "admin_user",
                user.getId(), Map.of("username", user.getUsername()));
        return new AdminLoginResponse(user.getId(), token, user.getDisplayName(), user.getRole());
    }
}