package com.todayeat.module.dashboard.dto;

import java.time.LocalDateTime;
import java.util.List;

/**
 * 工作台概览数据。
 */
public record DashboardOverviewVO(
        long userCount,
        long shopCount,
        long dishCount,
        long tutorialCount,
        long pendingReviewCount,
        List<RecentLog> recentLogs,
        List<PendingTutorial> pendingTutorials
) {

    /** 最近操作记录 */
    public record RecentLog(Long id, String adminName, String module, String action, LocalDateTime createdAt) {
    }

    /** 待审核教程 */
    public record PendingTutorial(Long id, String title, String authorName, LocalDateTime createdAt) {
    }
}