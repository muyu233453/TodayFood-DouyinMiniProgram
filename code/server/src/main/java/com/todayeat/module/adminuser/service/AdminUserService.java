package com.todayeat.module.adminuser.service;

import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
import com.baomidou.mybatisplus.core.toolkit.Wrappers;
import com.baomidou.mybatisplus.extension.plugins.pagination.Page;
import com.todayeat.common.api.PageResult;
import com.todayeat.common.error.BusinessException;
import com.todayeat.common.error.ErrorCode;
import com.todayeat.module.adminauth.entity.AdminUser;
import com.todayeat.module.adminauth.repository.AdminUserMapper;
import com.todayeat.module.adminuser.dto.AdminPasswordResetRequest;
import com.todayeat.module.adminuser.dto.AdminUserCreateRequest;
import com.todayeat.module.adminuser.dto.AdminUserUpdateRequest;
import com.todayeat.module.adminuser.dto.AdminUserVO;
import com.todayeat.module.auditlog.service.OperationLogService;
import com.todayeat.security.LoginUser;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.util.StringUtils;

import java.util.Map;

/**
 * 后台账号管理（A8）：仅超级管理员可操作。
 */
@Service
@RequiredArgsConstructor
public class AdminUserService {

    private static final int ROLE_SUPER_ADMIN = 1;
    private static final int STATUS_ENABLED = 1;
    private static final int STATUS_DISABLED = 2;

    private final AdminUserMapper adminUserMapper;
    private final PasswordEncoder passwordEncoder;
    private final OperationLogService operationLogService;

    public PageResult<AdminUserVO> page(long page, long pageSize, String keyword, Integer status) {
        requireSuperAdmin();
        Page<AdminUser> pageRequest = new Page<>(Math.max(page, 1), Math.min(Math.max(pageSize, 1), 100));
        LambdaQueryWrapper<AdminUser> wrapper = Wrappers.lambdaQuery();
        if (StringUtils.hasText(keyword)) {
            String value = keyword.trim();
            wrapper.and(w -> w.like(AdminUser::getUsername, value)
                    .or()
                    .like(AdminUser::getDisplayName, value));
        }
        if (status != null) {
            wrapper.eq(AdminUser::getStatus, status);
        }
        wrapper.orderByAsc(AdminUser::getId);
        return PageResult.of(adminUserMapper.selectPage(pageRequest, wrapper).convert(AdminUserVO::from));
    }

    public AdminUserVO create(AdminUserCreateRequest request) {
        requireSuperAdmin();
        String username = request.getUsername().trim();
        Long exists = adminUserMapper.selectCount(Wrappers.<AdminUser>lambdaQuery()
                .eq(AdminUser::getUsername, username));
        if (exists != null && exists > 0) {
            throw new BusinessException(ErrorCode.CONFLICT, "账号已存在");
        }
        AdminUser user = new AdminUser();
        user.setUsername(username);
        user.setPasswordHash(passwordEncoder.encode(request.getPassword()));
        user.setDisplayName(request.getDisplayName().trim());
        user.setRole(request.getRole());
        user.setStatus(STATUS_ENABLED);
        adminUserMapper.insert(user);
        operationLogService.record("account", "create", "admin_user", user.getId(),
                Map.of("username", username, "role", user.getRole()));
        return AdminUserVO.from(user);
    }

    public AdminUserVO update(Long id, AdminUserUpdateRequest request) {
        AdminUser current = requireSuperAdmin();
        AdminUser target = getExisting(id);
        if (target.getId().equals(current.getId()) && !target.getRole().equals(request.getRole())) {
            throw new BusinessException(ErrorCode.BAD_REQUEST, "不能修改自己的角色");
        }
        target.setDisplayName(request.getDisplayName().trim());
        target.setRole(request.getRole());
        adminUserMapper.updateById(target);
        operationLogService.record("account", "update", "admin_user", id,
                Map.of("displayName", target.getDisplayName(), "role", target.getRole()));
        return AdminUserVO.from(target);
    }

    public void updateStatus(Long id, Integer status) {
        AdminUser current = requireSuperAdmin();
        if (status == null || (status != STATUS_ENABLED && status != STATUS_DISABLED)) {
            throw new BusinessException(ErrorCode.BAD_REQUEST, "状态不合法");
        }
        AdminUser target = getExisting(id);
        if (target.getId().equals(current.getId()) && status == STATUS_DISABLED) {
            throw new BusinessException(ErrorCode.BAD_REQUEST, "不能停用自己的账号");
        }
        target.setStatus(status);
        adminUserMapper.updateById(target);
        operationLogService.record("account", "status", "admin_user", id, Map.of("status", status));
    }

    public void resetPassword(Long id, AdminPasswordResetRequest request) {
        requireSuperAdmin();
        AdminUser target = getExisting(id);
        target.setPasswordHash(passwordEncoder.encode(request.getPassword()));
        adminUserMapper.updateById(target);
        operationLogService.record("account", "reset_password", "admin_user", id, Map.of());
    }

    private AdminUser getExisting(Long id) {
        AdminUser user = adminUserMapper.selectById(id);
        if (user == null) {
            throw new BusinessException(ErrorCode.NOT_FOUND, "后台账号不存在");
        }
        return user;
    }

    /**
     * 校验当前登录人是否为启用状态的超级管理员。
     */
    private AdminUser requireSuperAdmin() {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        if (authentication == null
                || !(authentication.getPrincipal() instanceof LoginUser loginUser)
                || !loginUser.isAdmin()) {
            throw new BusinessException(ErrorCode.UNAUTHORIZED);
        }
        AdminUser current = adminUserMapper.selectById(loginUser.id());
        if (current == null || !Integer.valueOf(ROLE_SUPER_ADMIN).equals(current.getRole())
                || !Integer.valueOf(STATUS_ENABLED).equals(current.getStatus())) {
            throw new BusinessException(ErrorCode.FORBIDDEN, "仅超级管理员可管理后台账号");
        }
        return current;
    }
}