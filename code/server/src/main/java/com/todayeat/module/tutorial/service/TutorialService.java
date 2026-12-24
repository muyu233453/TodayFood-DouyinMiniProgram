package com.todayeat.module.tutorial.service;

import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
import com.baomidou.mybatisplus.core.toolkit.Wrappers;
import com.baomidou.mybatisplus.extension.plugins.pagination.Page;
import com.todayeat.common.api.PageResult;
import com.todayeat.common.error.BusinessException;
import com.todayeat.common.error.ErrorCode;
import com.todayeat.module.account.entity.AppUser;
import com.todayeat.module.account.repository.AppUserMapper;
import com.todayeat.module.auditlog.service.OperationLogService;
import com.todayeat.module.tutorial.dto.TutorialSaveRequest;
import com.todayeat.module.tutorial.dto.TutorialVO;
import com.todayeat.module.tutorial.entity.CookingDish;
import com.todayeat.module.tutorial.entity.Tutorial;
import com.todayeat.module.tutorial.repository.CookingDishMapper;
import com.todayeat.module.tutorial.repository.TutorialMapper;
import com.todayeat.security.LoginUser;
import lombok.RequiredArgsConstructor;
import org.springframework.dao.DuplicateKeyException;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.util.StringUtils;

import java.time.LocalDateTime;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Set;
import java.util.function.Function;
import java.util.stream.Collectors;

/**
 * 教程管理（A6 素材 / A7 审核）。
 */
@Service
@RequiredArgsConstructor
public class TutorialService {

    private static final int SOURCE_USER = 1;
    private static final int SOURCE_ADMIN = 2;

    private static final int STATUS_PENDING = 0;
    private static final int STATUS_APPROVED = 1;
    private static final int STATUS_REJECTED = 2;
    private static final int STATUS_OFFLINE = 3;
    private static final int STATUS_DELETED = 4;

    private final TutorialMapper tutorialMapper;
    private final CookingDishMapper cookingDishMapper;
    private final AppUserMapper appUserMapper;
    private final OperationLogService operationLogService;

    /** A6 教程菜品库：仅展示审核通过 / 已下线的用户教程 */
    public PageResult<TutorialVO> pageAdmin(long page, long pageSize, Integer status, String keyword) {
        LambdaQueryWrapper<Tutorial> wrapper = Wrappers.lambdaQuery();
        wrapper.eq(Tutorial::getSource, SOURCE_USER);
        wrapper.isNull(Tutorial::getDeletedAt);
        if (status != null) {
            wrapper.eq(Tutorial::getStatus, status);
        } else {
            wrapper.in(Tutorial::getStatus, STATUS_APPROVED, STATUS_OFFLINE);
        }
        if (StringUtils.hasText(keyword)) {
            wrapper.like(Tutorial::getTitle, keyword.trim());
        }
        wrapper.orderByDesc(Tutorial::getId);
        Page<Tutorial> result = tutorialMapper.selectPage(newPage(page, pageSize), wrapper);
        return PageResult.of(toVOs(result.getRecords()), result.getTotal(), result.getCurrent(), result.getSize());
    }

    /** U3 视频页列表：仅已通过教程，可按标题搜索 */
    public PageResult<TutorialVO> pageApp(long page, long pageSize, String keyword) {
        LambdaQueryWrapper<Tutorial> wrapper = Wrappers.lambdaQuery();
        wrapper.eq(Tutorial::getStatus, STATUS_APPROVED);
        wrapper.isNull(Tutorial::getDeletedAt);
        if (StringUtils.hasText(keyword)) {
            wrapper.like(Tutorial::getTitle, keyword.trim());
        }
        wrapper.orderByDesc(Tutorial::getId);
        Page<Tutorial> result = tutorialMapper.selectPage(newPage(page, pageSize), wrapper);
        return PageResult.of(toVOs(result.getRecords()), result.getTotal(), result.getCurrent(), result.getSize());
    }

    /** U1 做饭抽取候选：已通过且未删除，且所属制作菜品 ACTIVE 未删除的教程 */
    public List<TutorialVO> listCookCandidates() {
        List<Tutorial> tutorials = tutorialMapper.selectList(Wrappers.<Tutorial>lambdaQuery()
                .eq(Tutorial::getStatus, STATUS_APPROVED)
                .isNull(Tutorial::getDeletedAt));
        if (tutorials.isEmpty()) {
            return List.of();
        }
        Set<Long> dishIds = tutorials.stream().map(Tutorial::getCookingDishId)
                .filter(Objects::nonNull).collect(Collectors.toCollection(HashSet::new));
        Map<Long, CookingDish> dishes = dishIds.isEmpty() ? Map.of()
                : cookingDishMapper.selectBatchIds(dishIds).stream()
                .filter(dish -> Integer.valueOf(1).equals(dish.getStatus()) && dish.getDeletedAt() == null)
                .collect(Collectors.toMap(CookingDish::getId, Function.identity()));
        return toVOs(tutorials.stream()
                .filter(tutorial -> dishes.containsKey(tutorial.getCookingDishId()))
                .toList());
    }

    /** 批量查询制作菜品的标签词条，返回 dishId → 标签名列表（供 AI 筛选使用）。 */
    public Map<Long, List<String>> listDishTags(List<Long> dishIds) {
        if (dishIds == null || dishIds.isEmpty()) {
            return Map.of();
        }
        return cookingDishMapper.selectTagNamesByDishIds(dishIds).stream()
                .collect(Collectors.groupingBy(
                        row -> ((Number) row.get("dishId")).longValue(),
                        Collectors.mapping(row -> (String) row.get("tagName"), Collectors.toList())));
    }

    /** U3 用户发布教程：进入待审核 */
    public TutorialVO createUserTutorial(Long userId, TutorialSaveRequest request) {
        CookingDish dish = findOrCreateDish(request.getDishName().trim(), request.getCoverUrl().trim());
        Tutorial tutorial = new Tutorial();
        tutorial.setCookingDishId(dish.getId());
        tutorial.setAuthorId(userId);
        tutorial.setSource(SOURCE_USER);
        tutorial.setTitle(request.getTitle().trim());
        tutorial.setCoverUrl(request.getCoverUrl().trim());
        tutorial.setVideoUrl(request.getVideoUrl().trim());
        tutorial.setStatus(STATUS_PENDING);
        tutorialMapper.insert(tutorial);
        return toVOs(List.of(tutorial)).get(0);
    }

    /** A6 新增素材：保存即上线 */
    public TutorialVO create(TutorialSaveRequest request) {
        CookingDish dish = findOrCreateDish(request.getDishName().trim(), request.getCoverUrl().trim());
        Tutorial tutorial = new Tutorial();
        tutorial.setCookingDishId(dish.getId());
        tutorial.setSource(SOURCE_ADMIN);
        tutorial.setTitle(request.getTitle().trim());
        tutorial.setCoverUrl(request.getCoverUrl().trim());
        tutorial.setVideoUrl(request.getVideoUrl().trim());
        tutorial.setStatus(STATUS_APPROVED);
        tutorial.setPublishedAt(LocalDateTime.now());
        tutorialMapper.insert(tutorial);
        operationLogService.record("tutorial", "create", "tutorial", tutorial.getId(),
                Map.of("title", tutorial.getTitle()));
        return TutorialVO.from(tutorial, dish.getName(), null);
    }

    /** A6 编辑素材 */
    public TutorialVO update(Long id, TutorialSaveRequest request) {
        Tutorial tutorial = getExisting(id);
        if (!Integer.valueOf(SOURCE_ADMIN).equals(tutorial.getSource())) {
            throw new BusinessException(ErrorCode.BAD_REQUEST, "仅运营素材可编辑");
        }
        CookingDish dish = findOrCreateDish(request.getDishName().trim(), request.getCoverUrl().trim());
        tutorial.setCookingDishId(dish.getId());
        tutorial.setTitle(request.getTitle().trim());
        tutorial.setCoverUrl(request.getCoverUrl().trim());
        tutorial.setVideoUrl(request.getVideoUrl().trim());
        tutorialMapper.updateById(tutorial);
        operationLogService.record("tutorial", "update", "tutorial", id, Map.of("title", tutorial.getTitle()));
        return TutorialVO.from(tutorial, dish.getName(), null);
    }

    /** A6 上线 / 下线 */
    public void updateStatus(Long id, Integer status, String reason) {
        Tutorial tutorial = getExisting(id);
        if (status == null || (status != STATUS_APPROVED && status != STATUS_OFFLINE)) {
            throw new BusinessException(ErrorCode.BAD_REQUEST, "状态不合法");
        }
        Integer current = tutorial.getStatus();
        if (!Integer.valueOf(STATUS_APPROVED).equals(current) && !Integer.valueOf(STATUS_OFFLINE).equals(current)) {
            throw new BusinessException(ErrorCode.BAD_REQUEST, "仅已通过或已下线的教程可执行上下线");
        }
        if (status == STATUS_OFFLINE && !StringUtils.hasText(reason)) {
            throw new BusinessException(ErrorCode.BAD_REQUEST, "请填写下线原因");
        }
        LocalDateTime now = LocalDateTime.now();
        tutorialMapper.update(null, Wrappers.<Tutorial>lambdaUpdate()
                .eq(Tutorial::getId, id)
                .set(Tutorial::getStatus, status)
                .set(Tutorial::getOfflineReason, status == STATUS_OFFLINE ? reason.trim() : null)
                .set(Tutorial::getPublishedAt, status == STATUS_APPROVED ? now : tutorial.getPublishedAt())
                .set(Tutorial::getReviewedBy, status == STATUS_OFFLINE ? currentAdminId() : tutorial.getReviewedBy())
                .set(Tutorial::getReviewedAt, status == STATUS_OFFLINE ? now : tutorial.getReviewedAt()));
        operationLogService.record("tutorial", "status", "tutorial", id, Map.of("status", status));
    }

    /** A6 删除素材 */
    public void delete(Long id) {
        getExisting(id);
        tutorialMapper.update(null, Wrappers.<Tutorial>lambdaUpdate()
                .eq(Tutorial::getId, id)
                .set(Tutorial::getStatus, STATUS_DELETED)
                .set(Tutorial::getDeletedAt, LocalDateTime.now()));
        operationLogService.record("tutorial", "delete", "tutorial", id, Map.of());
    }

    /** A7 审核列表：默认待审核 */
    public PageResult<TutorialVO> pageReviews(long page, long pageSize, Integer status) {
        int targetStatus = status == null ? STATUS_PENDING : status;
        LambdaQueryWrapper<Tutorial> wrapper = Wrappers.lambdaQuery();
        wrapper.eq(Tutorial::getSource, SOURCE_USER);
        wrapper.isNull(Tutorial::getDeletedAt);
        wrapper.eq(Tutorial::getStatus, targetStatus);
        wrapper.orderByAsc(Tutorial::getId);
        Page<Tutorial> result = tutorialMapper.selectPage(newPage(page, pageSize), wrapper);
        return PageResult.of(toVOs(result.getRecords()), result.getTotal(), result.getCurrent(), result.getSize());
    }

    /** A7 审核通过 */
    public void approve(Long tutorialId) {
        Tutorial tutorial = requireUserTutorial(tutorialId);
        if (!Integer.valueOf(STATUS_PENDING).equals(tutorial.getStatus())) {
            throw new BusinessException(ErrorCode.BAD_REQUEST, "仅待审核教程可通过");
        }
        LocalDateTime now = LocalDateTime.now();
        tutorialMapper.update(null, Wrappers.<Tutorial>lambdaUpdate()
                .eq(Tutorial::getId, tutorialId)
                .set(Tutorial::getStatus, STATUS_APPROVED)
                .set(Tutorial::getPublishedAt, now)
                .set(Tutorial::getReviewedBy, currentAdminId())
                .set(Tutorial::getReviewedAt, now));
        operationLogService.record("review", "approve", "tutorial", tutorialId, Map.of());
    }

    /** A7 审核驳回 */
    public void reject(Long tutorialId, String reason) {
        Tutorial tutorial = requireUserTutorial(tutorialId);
        if (!Integer.valueOf(STATUS_PENDING).equals(tutorial.getStatus())) {
            throw new BusinessException(ErrorCode.BAD_REQUEST, "仅待审核教程可驳回");
        }
        LocalDateTime now = LocalDateTime.now();
        tutorialMapper.update(null, Wrappers.<Tutorial>lambdaUpdate()
                .eq(Tutorial::getId, tutorialId)
                .set(Tutorial::getStatus, STATUS_REJECTED)
                .set(Tutorial::getRejectReason, reason.trim())
                .set(Tutorial::getReviewedBy, currentAdminId())
                .set(Tutorial::getReviewedAt, now));
        operationLogService.record("review", "reject", "tutorial", tutorialId, Map.of("reason", reason.trim()));
    }

    /** A7 下架已通过教程 */
    public void offline(Long tutorialId, String reason) {
        Tutorial tutorial = requireUserTutorial(tutorialId);
        if (!Integer.valueOf(STATUS_APPROVED).equals(tutorial.getStatus())) {
            throw new BusinessException(ErrorCode.BAD_REQUEST, "仅已通过教程可下架");
        }
        LocalDateTime now = LocalDateTime.now();
        tutorialMapper.update(null, Wrappers.<Tutorial>lambdaUpdate()
                .eq(Tutorial::getId, tutorialId)
                .set(Tutorial::getStatus, STATUS_OFFLINE)
                .set(Tutorial::getOfflineReason, reason.trim())
                .set(Tutorial::getReviewedBy, currentAdminId())
                .set(Tutorial::getReviewedAt, now));
        operationLogService.record("review", "offline", "tutorial", tutorialId, Map.of("reason", reason.trim()));
    }

    private Tutorial getExisting(Long id) {
        Tutorial tutorial = tutorialMapper.selectOne(Wrappers.<Tutorial>lambdaQuery()
                .eq(Tutorial::getId, id)
                .isNull(Tutorial::getDeletedAt));
        if (tutorial == null) {
            throw new BusinessException(ErrorCode.NOT_FOUND, "教程不存在或已删除");
        }
        return tutorial;
    }

    private Tutorial requireUserTutorial(Long id) {
        Tutorial tutorial = getExisting(id);
        if (!Integer.valueOf(SOURCE_USER).equals(tutorial.getSource())) {
            throw new BusinessException(ErrorCode.BAD_REQUEST, "该内容不是用户发布教程");
        }
        return tutorial;
    }

    /**
     * 菜名归入或新建制作菜品。
     */
    private CookingDish findOrCreateDish(String name, String coverUrl) {
        CookingDish dish = cookingDishMapper.selectOne(Wrappers.<CookingDish>lambdaQuery()
                .eq(CookingDish::getName, name)
                .isNull(CookingDish::getDeletedAt)
                .last("LIMIT 1"));
        if (dish != null) {
            return dish;
        }
        CookingDish created = new CookingDish();
        created.setName(name);
        created.setCoverUrl(coverUrl);
        created.setStatus(1);
        try {
            cookingDishMapper.insert(created);
            return created;
        } catch (DuplicateKeyException e) {
            CookingDish existing = cookingDishMapper.selectOne(Wrappers.<CookingDish>lambdaQuery()
                    .eq(CookingDish::getName, name)
                    .isNull(CookingDish::getDeletedAt)
                    .last("LIMIT 1"));
            if (existing == null) {
                throw new BusinessException(ErrorCode.CONFLICT, "菜品创建失败，请重试");
            }
            return existing;
        }
    }

    private List<TutorialVO> toVOs(List<Tutorial> tutorials) {
        if (tutorials.isEmpty()) {
            return List.of();
        }
        Set<Long> dishIds = tutorials.stream().map(Tutorial::getCookingDishId)
                .filter(Objects::nonNull).collect(Collectors.toCollection(HashSet::new));
        Set<Long> authorIds = tutorials.stream().map(Tutorial::getAuthorId)
                .filter(Objects::nonNull).collect(Collectors.toCollection(HashSet::new));
        Map<Long, CookingDish> dishes = dishIds.isEmpty() ? Map.of()
                : cookingDishMapper.selectBatchIds(dishIds).stream()
                .collect(Collectors.toMap(CookingDish::getId, Function.identity()));
        Map<Long, AppUser> authors = authorIds.isEmpty() ? Map.of()
                : appUserMapper.selectBatchIds(authorIds).stream()
                .collect(Collectors.toMap(AppUser::getId, Function.identity()));
        return tutorials.stream()
                .map(tutorial -> {
                    CookingDish dish = dishes.get(tutorial.getCookingDishId());
                    String dishName = dish == null ? "菜品已删除" : dish.getName();
                    String authorName = null;
                    if (tutorial.getAuthorId() != null) {
                        AppUser author = authors.get(tutorial.getAuthorId());
                        authorName = author == null ? "已注销用户" : author.getNickname();
                    }
                    return TutorialVO.from(tutorial, dishName, authorName);
                })
                .toList();
    }

    private Page<Tutorial> newPage(long page, long pageSize) {
        return new Page<>(Math.max(page, 1), Math.min(Math.max(pageSize, 1), 100));
    }

    private Long currentAdminId() {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        if (authentication == null || !(authentication.getPrincipal() instanceof LoginUser loginUser)) {
            throw new BusinessException(ErrorCode.UNAUTHORIZED);
        }
        return loginUser.id();
    }
}