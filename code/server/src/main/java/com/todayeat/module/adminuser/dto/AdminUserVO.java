package com.todayeat.module.adminuser.dto;

import com.todayeat.module.adminauth.entity.AdminUser;

import java.time.LocalDateTime;

/**
 * 后台账号列表项。
 */
public record AdminUserVO(
        Long id,
        String username,
        String displayName,
        Integer role,
        Integer status,
        LocalDateTime lastLoginAt,
        LocalDateTime createdAt
) {

    public static AdminUserVO from(AdminUser user) {
        return new AdminUserVO(
                user.getId(),
                user.getUsername(),
                user.getDisplayName(),
                user.getRole(),
                user.getStatus(),
                user.getLastLoginAt(),
                user.getCreatedAt()
        );
    }
}