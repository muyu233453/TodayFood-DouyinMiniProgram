package com.todayeat.common.security;

import com.todayeat.common.error.BusinessException;
import com.todayeat.common.error.ErrorCode;
import com.todayeat.security.LoginUser;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;

/**
 * 当前登录用户工具：从 SecurityContext 获取小程序用户 ID。
 */
public final class SecurityUtils {

    private SecurityUtils() {
    }

    /**
     * 返回当前登录小程序用户 ID，未登录或为后台账号时返回 null。
     */
    public static Long currentUserIdOrNull() {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        if (authentication != null && authentication.getPrincipal() instanceof LoginUser loginUser
                && !loginUser.isAdmin()) {
            return loginUser.id();
        }
        return null;
    }

    /**
     * 返回当前登录小程序用户 ID，未登录时抛出未授权异常。
     */
    public static Long currentUserId() {
        Long id = currentUserIdOrNull();
        if (id == null) {
            throw new BusinessException(ErrorCode.UNAUTHORIZED);
        }
        return id;
    }
}