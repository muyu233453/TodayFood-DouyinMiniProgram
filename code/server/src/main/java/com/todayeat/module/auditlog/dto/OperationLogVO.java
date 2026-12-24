package com.todayeat.module.auditlog.dto;

import java.time.LocalDateTime;

/**
 * 操作日志列表项，detail 为解析后的结构化对象。
 */
public record OperationLogVO(
        Long id,
        Long adminId,
        String adminName,
        String module,
        String action,
        String targetType,
        Long targetId,
        Integer result,
        Object detail,
        String ip,
        LocalDateTime createdAt
) {
}