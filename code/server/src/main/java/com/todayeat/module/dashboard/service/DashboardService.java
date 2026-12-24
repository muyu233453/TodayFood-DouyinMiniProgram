package com.todayeat.module.dashboard.service;

import com.baomidou.mybatisplus.core.toolkit.Wrappers;
import com.baomidou.mybatisplus.extension.plugins.pagination.Page;
import com.todayeat.module.account.entity.AppUser;
import com.todayeat.module.account.repository.AppUserMapper;
import com.todayeat.module.adminauth.entity.AdminUser;
import com.todayeat.module.adminauth.repository.AdminUserMapper;
import com.todayeat.module.auditlog.entity.OperationLog;
import com.todayeat.module.auditlog.repository.OperationLogMapper;
import com.todayeat.module.dashboard.dto.DashboardOverviewVO;
import com.todayeat.module.dish.entity.Dish;
import com.todayeat.module.dish.repository.DishMapper;
import com.todayeat.module.store.entity.Shop;
import com.todayeat.module.store.repository.ShopMapper;
import com.todayeat.module.tutorial.entity.Tutorial;
import com.todayeat.module.tutorial.repository.TutorialMapper;
import com.todayeat.security.LoginUser;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.Map;
import java.util.function.Function;
import java.util.stream.Collectors;

/**
 * 工作台（A1）：核心数据概览、最近操作与待审教程。
 */
@Service
@RequiredArgsConstructor
public class DashboardService {

    private static final int STATUS_ON = 1;
    private static final int STATUS_CANCELLED = 3;
    private static final int ROLE_SUPER_ADMIN = 1;
    private static final int SOURCE_USER = 1;
    private static final int STATUS_PENDING = 0;
    private static final int STATUS_APPROVED = 1;
    private static final int RECENT_SIZE = 5;

    private final AppUserMapper appUserMapper;
    private final ShopMapper shopMapper;
    private final DishMapper dishMapper;
    private final TutorialMapper tutorialMapper;
    private final OperationLogMapper operationLogMapper;
    private final AdminUserMapper adminUserMapper;

    public DashboardOverviewVO overview() {
        long userCount = count(appUserMapper.selectCount(Wrappers.<AppUser>lambdaQuery()
                .ne(AppUser::getStatus, STATUS_CANCELLED)));
        long shopCount = count(shopMapper.selectCount(Wrappers.<Shop>lambdaQuery()
                .eq(Shop::getStatus, STATUS_ON)
                .isNull(Shop::getDeletedAt)));
        long dishCount = count(dishMapper.selectCount(Wrappers.<Dish>lambdaQuery()
                .eq(Dish::getStatus, STATUS_ON)
                .isNull(Dish::getDeletedAt)));
        long tutorialCount = count(tutorialMapper.selectCount(Wrappers.<Tutorial>lambdaQuery()
                .eq(Tutorial::getSource, SOURCE_USER)
                .eq(Tutorial::getStatus, STATUS_APPROVED)
                .isNull(Tutorial::getDeletedAt)));
        long pendingReviewCount = count(tutorialMapper.selectCount(Wrappers.<Tutorial>lambdaQuery()
                .eq(Tutorial::getSource, SOURCE_USER)
                .eq(Tutorial::getStatus, STATUS_PENDING)
                .isNull(Tutorial::getDeletedAt)));

        List<OperationLog> logs = isSuperAdmin()
                ? operationLogMapper.selectPage(new Page<>(1, RECENT_SIZE),
                Wrappers.<OperationLog>lambdaQuery().orderByDesc(OperationLog::getId)).getRecords()
                : List.of();
        List<DashboardOverviewVO.RecentLog> recentLogs = logs.stream()
                .map(log -> new DashboardOverviewVO.RecentLog(
                        log.getId(), log.getAdminName(), log.getModule(), log.getAction(), log.getCreatedAt()))
                .toList();

        List<Tutorial> pendings = tutorialMapper.selectPage(new Page<>(1, RECENT_SIZE),
                Wrappers.<Tutorial>lambdaQuery()
                        .eq(Tutorial::getSource, SOURCE_USER)
                        .eq(Tutorial::getStatus, STATUS_PENDING)
                        .isNull(Tutorial::getDeletedAt)
                        .orderByAsc(Tutorial::getId)).getRecords();
        Map<Long, AppUser> authors = loadAuthors(pendings);
        List<DashboardOverviewVO.PendingTutorial> pendingTutorials = pendings.stream()
                .map(tutorial -> new DashboardOverviewVO.PendingTutorial(
                        tutorial.getId(),
                        tutorial.getTitle(),
                        authorName(authors.get(tutorial.getAuthorId())),
                        tutorial.getCreatedAt()))
                .toList();

        return new DashboardOverviewVO(userCount, shopCount, dishCount, tutorialCount, pendingReviewCount,
                recentLogs, pendingTutorials);
    }

    private Map<Long, AppUser> loadAuthors(List<Tutorial> tutorials) {
        List<Long> authorIds = tutorials.stream()
                .map(Tutorial::getAuthorId)
                .filter(java.util.Objects::nonNull)
                .distinct()
                .toList();
        if (authorIds.isEmpty()) {
            return Map.of();
        }
        return appUserMapper.selectBatchIds(authorIds).stream()
                .collect(Collectors.toMap(AppUser::getId, Function.identity()));
    }

    private String authorName(AppUser author) {
        return author == null ? "已注销用户" : author.getNickname();
    }

    /**
     * 最近操作记录仅超级管理员可见，运营账号不返回日志内容。
     */
    private boolean isSuperAdmin() {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        if (authentication == null || !(authentication.getPrincipal() instanceof LoginUser loginUser)
                || !loginUser.isAdmin()) {
            return false;
        }
        AdminUser admin = adminUserMapper.selectById(loginUser.id());
        return admin != null && Integer.valueOf(ROLE_SUPER_ADMIN).equals(admin.getRole());
    }

    private long count(Long value) {
        return value == null ? 0L : value;
    }
}