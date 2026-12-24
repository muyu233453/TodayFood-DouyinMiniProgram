package com.todayeat.module.useradmin.service;

import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
import com.baomidou.mybatisplus.core.toolkit.Wrappers;
import com.baomidou.mybatisplus.extension.plugins.pagination.Page;
import com.todayeat.common.api.PageResult;
import com.todayeat.common.error.BusinessException;
import com.todayeat.common.error.ErrorCode;
import com.todayeat.module.account.entity.AppUser;
import com.todayeat.module.account.repository.AppUserMapper;
import com.todayeat.module.auditlog.service.OperationLogService;
import com.todayeat.module.useradmin.dto.AppUserVO;
import com.todayeat.security.LoginUser;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.util.StringUtils;

import java.time.LocalDateTime;
import java.util.Map;

/**
 * 用户管理（A2）：用户查询、封禁与解封。
 */
@Service
@RequiredArgsConstructor
public class UserAdminService {

    private static final int STATUS_NORMAL = 1;
    private static final int STATUS_BANNED = 2;
    private static final int STATUS_CANCELLED = 3;

    private final AppUserMapper appUserMapper;
    private final OperationLogService operationLogService;

    public PageResult<AppUserVO> page(long page, long pageSize, String keyword, Integer status) {
        Page<AppUser> pageRequest = new Page<>(Math.max(page, 1), Math.min(Math.max(pageSize, 1), 100));
        LambdaQueryWrapper<AppUser> wrapper = Wrappers.lambdaQuery();
        if (StringUtils.hasText(keyword)) {
            String value = keyword.trim();
            wrapper.and(w -> w.like(AppUser::getNickname, value)
                    .or()
                    .like(AppUser::getOpenId, value));
        }
        if (status != null) {
            wrapper.eq(AppUser::getStatus, status);
        }
        wrapper.orderByDesc(AppUser::getId);
        return PageResult.of(appUserMapper.selectPage(pageRequest, wrapper).convert(AppUserVO::from));
    }

    public void ban(Long id, String reason) {
        AppUser user = getExisting(id);
        if (Integer.valueOf(STATUS_CANCELLED).equals(user.getStatus())) {
            throw new BusinessException(ErrorCode.BAD_REQUEST, "已注销账号不可封禁");
        }
        if (Integer.valueOf(STATUS_BANNED).equals(user.getStatus())) {
            throw new BusinessException(ErrorCode.BAD_REQUEST, "该账号已被封禁");
        }
        appUserMapper.update(null, Wrappers.<AppUser>lambdaUpdate()
                .eq(AppUser::getId, id)
                .set(AppUser::getStatus, STATUS_BANNED)
                .set(AppUser::getBanReason, reason.trim())
                .set(AppUser::getBannedAt, LocalDateTime.now())
                .set(AppUser::getBannedBy, currentAdminId())
                .set(AppUser::getTokenVersion, nextTokenVersion(user)));
        operationLogService.record("user", "ban", "app_user", id, Map.of("reason", reason.trim()));
    }

    public void unban(Long id) {
        AppUser user = getExisting(id);
        if (Integer.valueOf(STATUS_CANCELLED).equals(user.getStatus())) {
            throw new BusinessException(ErrorCode.BAD_REQUEST, "已注销账号不可解封");
        }
        if (!Integer.valueOf(STATUS_BANNED).equals(user.getStatus())) {
            throw new BusinessException(ErrorCode.BAD_REQUEST, "该账号未被封禁");
        }
        appUserMapper.update(null, Wrappers.<AppUser>lambdaUpdate()
                .eq(AppUser::getId, id)
                .set(AppUser::getStatus, STATUS_NORMAL)
                .set(AppUser::getBanReason, null)
                .set(AppUser::getBannedAt, null)
                .set(AppUser::getBannedBy, null)
                .set(AppUser::getTokenVersion, nextTokenVersion(user)));
        operationLogService.record("user", "unban", "app_user", id, Map.of());
    }

    private AppUser getExisting(Long id) {
        AppUser user = appUserMapper.selectById(id);
        if (user == null) {
            throw new BusinessException(ErrorCode.NOT_FOUND, "用户不存在");
        }
        return user;
    }

    private int nextTokenVersion(AppUser user) {
        return (user.getTokenVersion() == null ? 1 : user.getTokenVersion()) + 1;
    }

    private Long currentAdminId() {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        if (authentication == null || !(authentication.getPrincipal() instanceof LoginUser loginUser)) {
            throw new BusinessException(ErrorCode.UNAUTHORIZED);
        }
        return loginUser.id();
    }
}