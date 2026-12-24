package com.todayeat.module.store.service;

import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
import com.baomidou.mybatisplus.core.conditions.query.QueryWrapper;
import com.baomidou.mybatisplus.core.toolkit.Wrappers;
import com.baomidou.mybatisplus.extension.plugins.pagination.Page;
import com.todayeat.common.api.PageResult;
import com.todayeat.common.error.BusinessException;
import com.todayeat.common.error.ErrorCode;
import com.todayeat.module.basedata.dto.TagVO;
import com.todayeat.module.basedata.entity.Region;
import com.todayeat.module.basedata.entity.ShopCategory;
import com.todayeat.module.basedata.entity.Tag;
import com.todayeat.module.basedata.repository.RegionMapper;
import com.todayeat.module.basedata.repository.ShopCategoryMapper;
import com.todayeat.module.basedata.repository.TagMapper;
import com.todayeat.module.auditlog.service.OperationLogService;
import com.todayeat.module.dish.entity.Dish;
import com.todayeat.module.dish.repository.DishMapper;
import com.todayeat.module.store.dto.ShopDishCreateRequest;
import com.todayeat.module.store.dto.ShopDishUpdateRequest;
import com.todayeat.module.store.dto.ShopDishVO;
import com.todayeat.module.store.dto.ShopSaveRequest;
import com.todayeat.module.store.dto.ShopVO;
import com.todayeat.module.store.entity.Shop;
import com.todayeat.module.store.entity.ShopDish;
import com.todayeat.module.store.entity.ShopDishTag;
import com.todayeat.module.store.repository.ShopDishMapper;
import com.todayeat.module.store.repository.ShopDishTagMapper;
import com.todayeat.module.store.repository.ShopMapper;
import com.todayeat.security.LoginUser;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.util.StringUtils;

import java.time.LocalDateTime;
import java.util.Collection;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.function.Function;
import java.util.stream.Collectors;

/**
 * 店铺管理（A3）：店铺维护、上下架、逻辑删除与店铺菜品关联。
 */
@Service
@RequiredArgsConstructor
public class ShopService {

    private static final int STATUS_ON = 1;
    private static final int STATUS_OFF = 2;

    private final ShopMapper shopMapper;
    private final ShopDishMapper shopDishMapper;
    private final ShopDishTagMapper shopDishTagMapper;
    private final TagMapper tagMapper;
    private final DishMapper dishMapper;
    private final ShopCategoryMapper shopCategoryMapper;
    private final RegionMapper regionMapper;
    private final OperationLogService operationLogService;

    public PageResult<ShopVO> page(long page, long pageSize, String keyword, Integer status,
                                  String city, Integer reviewStatus) {
        Page<Shop> pageRequest = new Page<>(Math.max(page, 1), Math.min(Math.max(pageSize, 1), 100));
        LambdaQueryWrapper<Shop> wrapper = Wrappers.lambdaQuery();
        wrapper.isNull(Shop::getDeletedAt);
        if (StringUtils.hasText(keyword)) {
            wrapper.like(Shop::getName, keyword.trim());
        }
        if (status != null) {
            wrapper.eq(Shop::getStatus, status);
        }
        if (StringUtils.hasText(city)) {
            wrapper.like(Shop::getCity, city.trim());
        }
        if (reviewStatus != null) {
            wrapper.eq(Shop::getReviewStatus, reviewStatus);
        }
        wrapper.orderByAsc(Shop::getCity);
        wrapper.orderByDesc(Shop::getId);
        Page<Shop> result = shopMapper.selectPage(pageRequest, wrapper);

        List<Long> shopIds = result.getRecords().stream().map(Shop::getId).toList();
        Map<Long, Long> dishCounts = countShopDish(shopIds);
        Map<Long, String> categoryNames = loadCategoryNames(result.getRecords());
        Map<Long, String> regionNames = loadRegionNames(result.getRecords());
        List<ShopVO> records = result.getRecords().stream()
                .map(shop -> ShopVO.from(
                        shop,
                        categoryNames.getOrDefault(shop.getCategoryId(), "未分类"),
                        regionNames.getOrDefault(shop.getRegionId(), "默认区域"),
                        dishCounts.getOrDefault(shop.getId(), 0L)))
                .toList();
        return PageResult.of(records, result.getTotal(), result.getCurrent(), result.getSize());
    }

    public ShopVO create(ShopSaveRequest request) {
        ShopCategory category = defaultCategory();
        Region region = defaultRegion();
        Shop shop = new Shop();
        applyRequest(shop, request);
        shop.setCategoryId(category.getId());
        shop.setRegionId(region.getId());
        shop.setCreatedBy(currentAdminId());
        shopMapper.insert(shop);
        operationLogService.record("shop", "create", "shop", shop.getId(), Map.of("name", shop.getName()));
        return ShopVO.from(shop, category.getName(), region.getName(), 0);
    }

    public ShopVO update(Long id, ShopSaveRequest request) {
        Shop shop = getExisting(id);
        applyRequest(shop, request);
        shopMapper.updateById(shop);
        operationLogService.record("shop", "update", "shop", id, Map.of("name", shop.getName()));
        long dishCount = countShopDish(List.of(id)).getOrDefault(id, 0L);
        return toVO(shop, dishCount);
    }

    public void updateStatus(Long id, Integer status) {
        if (status == null || (status != STATUS_ON && status != STATUS_OFF)) {
            throw new BusinessException(ErrorCode.BAD_REQUEST, "状态不合法");
        }
        getExisting(id);
        shopMapper.update(null, Wrappers.<Shop>lambdaUpdate()
                .eq(Shop::getId, id)
                .set(Shop::getStatus, status));
        operationLogService.record("shop", "status", "shop", id, Map.of("status", status));
    }

    public void delete(Long id) {
        getExisting(id);
        shopMapper.update(null, Wrappers.<Shop>lambdaUpdate()
                .eq(Shop::getId, id)
                .set(Shop::getDeletedAt, LocalDateTime.now()));
        operationLogService.record("shop", "delete", "shop", id, Map.of());
    }

    /** 标记汇总池店铺为已处理 / 未处理 */
    public void updateReviewStatus(Long id, Integer reviewStatus) {
        if (reviewStatus == null || (reviewStatus != 0 && reviewStatus != 1)) {
            throw new BusinessException(ErrorCode.BAD_REQUEST, "处理状态不合法");
        }
        getExisting(id);
        shopMapper.update(null, Wrappers.<Shop>lambdaUpdate()
                .eq(Shop::getId, id)
                .set(Shop::getReviewStatus, reviewStatus));
        operationLogService.record("shop", "review", "shop", id, Map.of("reviewStatus", reviewStatus));
    }

    /** 覆盖设置店铺菜品标签，标签按店铺菜品粒度生效 */
    public List<TagVO> updateDishTags(Long shopDishId, List<Long> tagIds) {
        ShopDish shopDish = shopDishMapper.selectById(shopDishId);
        if (shopDish == null) {
            throw new BusinessException(ErrorCode.NOT_FOUND, "店铺菜品不存在");
        }
        List<Long> distinctIds = tagIds == null ? List.of() : tagIds.stream()
                .filter(java.util.Objects::nonNull)
                .distinct()
                .toList();
        List<Tag> tags = distinctIds.isEmpty() ? List.of() : tagMapper.selectList(Wrappers.<Tag>lambdaQuery()
                .in(Tag::getId, distinctIds)
                .eq(Tag::getStatus, 1));
        if (tags.size() != distinctIds.size()) {
            throw new BusinessException(ErrorCode.BAD_REQUEST, "存在无效标签，请刷新后重试");
        }
        shopDishTagMapper.delete(Wrappers.<ShopDishTag>lambdaQuery()
                .eq(ShopDishTag::getShopDishId, shopDishId));
        for (Tag tag : tags) {
            ShopDishTag link = new ShopDishTag();
            link.setShopDishId(shopDishId);
            link.setTagId(tag.getId());
            shopDishTagMapper.insert(link);
        }
        operationLogService.record("shop_dish", "tags", "shop_dish", shopDishId, Map.of("tagIds", distinctIds));
        return tags.stream().map(TagVO::from).toList();
    }

    public PageResult<ShopDishVO> pageDishes(Long shopId, long page, long pageSize) {
        getExisting(shopId);
        Page<ShopDish> pageRequest = new Page<>(Math.max(page, 1), Math.min(Math.max(pageSize, 1), 100));
        Page<ShopDish> result = shopDishMapper.selectPage(pageRequest, Wrappers.<ShopDish>lambdaQuery()
                .eq(ShopDish::getShopId, shopId)
                .orderByDesc(ShopDish::getId));

        List<Long> dishIds = result.getRecords().stream().map(ShopDish::getDishId).toList();
        Map<Long, Dish> dishes = dishIds.isEmpty()
                ? Map.of()
                : dishMapper.selectBatchIds(dishIds).stream()
                .collect(Collectors.toMap(Dish::getId, Function.identity()));
        List<Long> shopDishIds = result.getRecords().stream().map(ShopDish::getId).toList();
        Map<Long, List<TagVO>> dishTags = loadDishTags(shopDishIds);
        List<ShopDishVO> records = result.getRecords().stream()
                .map(shopDish -> {
                    Dish dish = dishes.get(shopDish.getDishId());
                    String dishName = dish == null ? "菜品已删除"
                            : (dish.getDeletedAt() != null ? dish.getName() + "（已删除）" : dish.getName());
                    return ShopDishVO.from(shopDish, dishName, dish == null ? null : dish.getCoverUrl(),
                            dishTags.getOrDefault(shopDish.getId(), List.of()));
                })
                .toList();
        return PageResult.of(records, result.getTotal(), result.getCurrent(), result.getSize());
    }

    public ShopDishVO addDish(Long shopId, ShopDishCreateRequest request) {
        getExisting(shopId);
        Dish dish = dishMapper.selectOne(Wrappers.<Dish>lambdaQuery()
                .eq(Dish::getId, request.getDishId())
                .isNull(Dish::getDeletedAt));
        if (dish == null) {
            throw new BusinessException(ErrorCode.NOT_FOUND, "菜品不存在或已删除");
        }
        Long exists = shopDishMapper.selectCount(Wrappers.<ShopDish>lambdaQuery()
                .eq(ShopDish::getShopId, shopId)
                .eq(ShopDish::getDishId, request.getDishId()));
        if (exists != null && exists > 0) {
            throw new BusinessException(ErrorCode.CONFLICT, "该菜品已添加到本店");
        }
        ShopDish shopDish = new ShopDish();
        shopDish.setShopId(shopId);
        shopDish.setDishId(request.getDishId());
        shopDish.setGrouponUrl(request.getGrouponUrl().trim());
        shopDish.setStatus(STATUS_ON);
        shopDishMapper.insert(shopDish);
        operationLogService.record("shop_dish", "create", "shop_dish", shopDish.getId(),
                Map.of("shopId", shopId, "dishId", request.getDishId()));
        return ShopDishVO.from(shopDish, dish.getName(), dish.getCoverUrl());
    }

    public ShopDishVO updateDish(Long id, ShopDishUpdateRequest request) {
        ShopDish shopDish = shopDishMapper.selectById(id);
        if (shopDish == null) {
            throw new BusinessException(ErrorCode.NOT_FOUND, "店铺菜品不存在");
        }
        boolean changed = false;
        if (StringUtils.hasText(request.getGrouponUrl())) {
            shopDish.setGrouponUrl(request.getGrouponUrl().trim());
            changed = true;
        }
        if (request.getStatus() != null) {
            shopDish.setStatus(request.getStatus());
            changed = true;
        }
        if (!changed) {
            throw new BusinessException(ErrorCode.BAD_REQUEST, "请提交需要修改的内容");
        }
        shopDishMapper.updateById(shopDish);
        operationLogService.record("shop_dish", "update", "shop_dish", id, Map.of());
        Dish dish = dishMapper.selectById(shopDish.getDishId());
        return ShopDishVO.from(shopDish,
                dish == null ? "菜品已删除" : dish.getName(),
                dish == null ? null : dish.getCoverUrl());
    }

    public void deleteDish(Long id) {
        ShopDish shopDish = shopDishMapper.selectById(id);
        if (shopDish == null) {
            throw new BusinessException(ErrorCode.NOT_FOUND, "店铺菜品不存在");
        }
        shopDishMapper.deleteById(id);
        operationLogService.record("shop_dish", "delete", "shop_dish", id, Map.of());
    }

    private void applyRequest(Shop shop, ShopSaveRequest request) {
        shop.setName(request.getName().trim());
        shop.setCoverUrl(request.getCoverUrl().trim());
        shop.setAddress(request.getAddress().trim());
        shop.setLongitude(request.getLongitude());
        shop.setLatitude(request.getLatitude());
        shop.setGrouponShopUrl(StringUtils.hasText(request.getGrouponShopUrl())
                ? request.getGrouponShopUrl().trim() : null);
        shop.setStatus(request.getStatus() == null ? (shop.getStatus() == null ? STATUS_ON : shop.getStatus())
                : request.getStatus());
    }

    private Shop getExisting(Long id) {
        Shop shop = shopMapper.selectOne(Wrappers.<Shop>lambdaQuery()
                .eq(Shop::getId, id)
                .isNull(Shop::getDeletedAt));
        if (shop == null) {
            throw new BusinessException(ErrorCode.NOT_FOUND, "店铺不存在或已删除");
        }
        return shop;
    }

    private ShopVO toVO(Shop shop, long dishCount) {
        ShopCategory category = shop.getCategoryId() == null ? null : shopCategoryMapper.selectById(shop.getCategoryId());
        Region region = shop.getRegionId() == null ? null : regionMapper.selectById(shop.getRegionId());
        return ShopVO.from(shop,
                category == null ? "未分类" : category.getName(),
                region == null ? "默认区域" : region.getName(),
                dishCount);
    }

    private Map<Long, String> loadCategoryNames(List<Shop> shops) {
        Set<Long> ids = shops.stream().map(Shop::getCategoryId).filter(java.util.Objects::nonNull)
                .collect(Collectors.toCollection(HashSet::new));
        if (ids.isEmpty()) {
            return Map.of();
        }
        return shopCategoryMapper.selectBatchIds(ids).stream()
                .collect(Collectors.toMap(ShopCategory::getId, ShopCategory::getName));
    }

    private Map<Long, String> loadRegionNames(List<Shop> shops) {
        Set<Long> ids = shops.stream().map(Shop::getRegionId).filter(java.util.Objects::nonNull)
                .collect(Collectors.toCollection(HashSet::new));
        if (ids.isEmpty()) {
            return Map.of();
        }
        return regionMapper.selectBatchIds(ids).stream()
                .collect(Collectors.toMap(Region::getId, Region::getName));
    }

    private Map<Long, List<TagVO>> loadDishTags(Collection<Long> shopDishIds) {
        Map<Long, List<TagVO>> result = new HashMap<>();
        if (shopDishIds.isEmpty()) {
            return result;
        }
        List<ShopDishTag> links = shopDishTagMapper.selectList(Wrappers.<ShopDishTag>lambdaQuery()
                .in(ShopDishTag::getShopDishId, shopDishIds));
        if (links.isEmpty()) {
            return result;
        }
        Set<Long> tagIds = links.stream().map(ShopDishTag::getTagId).collect(Collectors.toSet());
        Map<Long, TagVO> tags = tagMapper.selectBatchIds(tagIds).stream()
                .collect(Collectors.toMap(Tag::getId, TagVO::from));
        for (ShopDishTag link : links) {
            TagVO tag = tags.get(link.getTagId());
            if (tag != null) {
                result.computeIfAbsent(link.getShopDishId(), key -> new java.util.ArrayList<>()).add(tag);
            }
        }
        return result;
    }

    private Map<Long, Long> countShopDish(Collection<Long> shopIds) {
        Map<Long, Long> result = new HashMap<>();
        if (shopIds.isEmpty()) {
            return result;
        }
        List<Map<String, Object>> rows = shopDishMapper.selectMaps(new QueryWrapper<ShopDish>()
                .select("shop_id AS shopId", "COUNT(*) AS cnt")
                .in("shop_id", shopIds)
                .groupBy("shop_id"));
        for (Map<String, Object> row : rows) {
            Object shopId = row.get("shopId");
            Object count = row.get("cnt");
            if (shopId instanceof Number id && count instanceof Number value) {
                result.put(id.longValue(), value.longValue());
            }
        }
        return result;
    }

    private ShopCategory defaultCategory() {
        ShopCategory category = shopCategoryMapper.selectOne(Wrappers.<ShopCategory>lambdaQuery()
                .eq(ShopCategory::getStatus, 1)
                .orderByAsc(ShopCategory::getId)
                .last("LIMIT 1"));
        if (category == null) {
            throw new BusinessException(ErrorCode.INTERNAL_ERROR, "尚未配置店铺分类，请先添加基础数据");
        }
        return category;
    }

    private Region defaultRegion() {
        Region region = regionMapper.selectOne(Wrappers.<Region>lambdaQuery()
                .eq(Region::getStatus, 1)
                .orderByAsc(Region::getId)
                .last("LIMIT 1"));
        if (region == null) {
            throw new BusinessException(ErrorCode.INTERNAL_ERROR, "尚未配置区域，请先添加基础数据");
        }
        return region;
    }

    private Long currentAdminId() {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        if (authentication == null || !(authentication.getPrincipal() instanceof LoginUser loginUser)) {
            throw new BusinessException(ErrorCode.UNAUTHORIZED);
        }
        return loginUser.id();
    }
}