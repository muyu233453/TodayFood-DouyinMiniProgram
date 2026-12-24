package com.todayeat.module.useradmin.dto;

import com.todayeat.module.account.entity.AppUser;

import java.time.LocalDateTime;

/**
 * 用户列表项（A2）。
 */
public record AppUserVO(
        Long id,
        String nickname,
        String openId,
        String avatarCode,
        String avatarUrl,
        Integer status,
        String banReason,
        LocalDateTime bannedAt,
        LocalDateTime firstAuthorizedAt,
        LocalDateTime lastLoginAt,
        LocalDateTime createdAt
) {

    public static AppUserVO from(AppUser user) {
        return new AppUserVO(
                user.getId(),
                user.getNickname(),
                user.getOpenId(),
                user.getAvatarCode(),
                user.getAvatarUrl(),
                user.getStatus(),
                user.getBanReason(),
                user.getBannedAt(),
                user.getFirstAuthorizedAt(),
                user.getLastLoginAt(),
                user.getCreatedAt()
        );
    }
}