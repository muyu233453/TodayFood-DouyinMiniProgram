package com.todayeat.module.auditlog.service;

import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
import com.baomidou.mybatisplus.core.toolkit.Wrappers;
import com.baomidou.mybatisplus.extension.plugins.pagination.Page;
import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.todayeat.common.api.PageResult;
import com.todayeat.common.error.BusinessException;
import com.todayeat.common.error.ErrorCode;
import com.todayeat.module.adminauth.entity.AdminUser;
import com.todayeat.module.adminauth.repository.AdminUserMapper;
import com.todayeat.module.auditlog.dto.OperationLogVO;
import com.todayeat.module.auditlog.entity.OperationLog;
import com.todayeat.module.auditlog.repository.OperationLogMapper;
import com.todayeat.security.LoginUser;
import jakarta.servlet.http.HttpServletRequest;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.util.StringUtils;
import org.springframework.web.context.request.RequestContextHolder;
import org.springframework.web.context.request.ServletRequestAttributes;

import java.time.LocalDateTime;
import java.util.Map;

/**
 * 操作日志（A9）：关键操作留痕与只读查询。
 */
@Service
@RequiredArgsConstructor
public class OperationLogService {

    private static final int ROLE_SUPER_ADMIN = 1;
    private static final int STATUS_ENABLED = 1;
    private static final int RESULT_SUCCESS = 1;

    private final OperationLogMapper operationLogMapper;
    private final AdminUserMapper adminUserMapper;
    private final ObjectMapper objectMapper;

    /**
     * 记录当前登录后台账号的操作；登录接口等无上下文场景使用 {@link #recordFor}。
     */
    public void record(String module, String action, String targetType, Long targetId, Map<String, Object> detail) {
        AdminUser admin = currentAdmin();
        if (admin == null) {
            return;
        }
        insert(admin.getId(), admin.getDisplayName(), module, action, targetType, targetId, detail);
    }

    /**
     * 指定操作人记录日志（用于登录成功等尚无 SecurityContext 的场景）。
     */
    public void recordFor(Long adminId, String adminName, String module, String action,
                          String targetType, Long targetId, Map<String, Object> detail) {
        insert(adminId, adminName, module, action, targetType, targetId, detail);
    }

    public PageResult<OperationLogVO> page(long page, long pageSize, Long adminId, String module,
                                           String action, LocalDateTime from, LocalDateTime to) {
        requireSuperAdmin();
        Page<OperationLog> pageRequest = new Page<>(Math.max(page, 1), Math.min(Math.max(pageSize, 1), 100));
        LambdaQueryWrapper<OperationLog> wrapper = Wrappers.lambdaQuery();
        if (adminId != null) {
            wrapper.eq(OperationLog::getAdminId, adminId);
        }
        if (StringUtils.hasText(module)) {
            wrapper.eq(OperationLog::getModule, module.trim());
        }
        if (StringUtils.hasText(action)) {
            wrapper.eq(OperationLog::getAction, action.trim());
        }
        if (from != null) {
            wrapper.ge(OperationLog::getCreatedAt, from);
        }
        if (to != null) {
            wrapper.le(OperationLog::getCreatedAt, to);
        }
        wrapper.orderByDesc(OperationLog::getId);
        Page<OperationLog> result = operationLogMapper.selectPage(pageRequest, wrapper);
        return PageResult.of(result.getRecords().stream().map(this::toVO).toList(),
                result.getTotal(), result.getCurrent(), result.getSize());
    }

    private void insert(Long adminId, String adminName, String module, String action,
                        String targetType, Long targetId, Map<String, Object> detail) {
        OperationLog log = new OperationLog();
        log.setAdminId(adminId);
        log.setAdminName(adminName == null ? "" : adminName);
        log.setModule(module);
        log.setAction(action);
        log.setTargetType(targetType);
        log.setTargetId(targetId);
        log.setResult(RESULT_SUCCESS);
        log.setDetail(toJson(detail));
        log.setIp(resolveIp());
        operationLogMapper.insert(log);
    }

    private OperationLogVO toVO(OperationLog log) {
        return new OperationLogVO(
                log.getId(),
                log.getAdminId(),
                log.getAdminName(),
                log.getModule(),
                log.getAction(),
                log.getTargetType(),
                log.getTargetId(),
                log.getResult(),
                parseDetail(log.getDetail()),
                log.getIp(),
                log.getCreatedAt()
        );
    }

    private String toJson(Map<String, Object> detail) {
        if (detail == null || detail.isEmpty()) {
            return null;
        }
        try {
            return objectMapper.writeValueAsString(detail);
        } catch (JsonProcessingException e) {
            return null;
        }
    }

    private Object parseDetail(String detail) {
        if (!StringUtils.hasText(detail)) {
            return null;
        }
        try {
            return objectMapper.readValue(detail, Object.class);
        } catch (JsonProcessingException e) {
            return detail;
        }
    }

    private AdminUser currentAdmin() {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        if (authentication == null || !(authentication.getPrincipal() instanceof LoginUser loginUser)
                || !loginUser.isAdmin()) {
            return null;
        }
        return adminUserMapper.selectById(loginUser.id());
    }

    private void requireSuperAdmin() {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        if (authentication == null || !(authentication.getPrincipal() instanceof LoginUser loginUser)
                || !loginUser.isAdmin()) {
            throw new BusinessException(ErrorCode.UNAUTHORIZED);
        }
        AdminUser current = adminUserMapper.selectById(loginUser.id());
        if (current == null || !Integer.valueOf(ROLE_SUPER_ADMIN).equals(current.getRole())
                || !Integer.valueOf(STATUS_ENABLED).equals(current.getStatus())) {
            throw new BusinessException(ErrorCode.FORBIDDEN, "仅超级管理员可查看操作日志");
        }
    }

    private String resolveIp() {
        if (!(RequestContextHolder.getRequestAttributes() instanceof ServletRequestAttributes attributes)) {
            return null;
        }
        HttpServletRequest request = attributes.getRequest();
        String forwarded = request.getHeader("X-Forwarded-For");
        if (StringUtils.hasText(forwarded)) {
            return forwarded.split(",")[0].trim();
        }
        return request.getRemoteAddr();
    }
}