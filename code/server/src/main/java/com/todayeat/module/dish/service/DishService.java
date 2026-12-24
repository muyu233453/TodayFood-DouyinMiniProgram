package com.todayeat.module.dish.service;

import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
import com.baomidou.mybatisplus.core.toolkit.Wrappers;
import com.baomidou.mybatisplus.extension.plugins.pagination.Page;
import com.todayeat.common.api.PageResult;
import com.todayeat.common.error.BusinessException;
import com.todayeat.common.error.ErrorCode;
import com.todayeat.module.auditlog.service.OperationLogService;
import com.todayeat.module.dish.dto.DishCreateRequest;
import com.todayeat.module.dish.dto.DishSaveRequest;
import com.todayeat.module.dish.dto.DishVO;
import com.todayeat.module.dish.entity.Dish;
import com.todayeat.module.dish.repository.DishMapper;
import com.todayeat.module.store.entity.Shop;
import com.todayeat.module.store.entity.ShopDish;
import com.todayeat.module.store.repository.ShopDishMapper;
import com.todayeat.module.store.repository.ShopMapper;
import lombok.RequiredArgsConstructor;
import org.springframework.dao.DuplicateKeyException;
import org.springframework.stereotype.Service;
import org.springframework.util.StringUtils;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

/**
 * 点单菜品库（A4）：菜品录入、编辑、上下架与逻辑删除。
 */
@Service
@RequiredArgsConstructor
public class DishService {

    private static final int STATUS_ON = 1;
    private static final int STATUS_OFF = 2;

    private final DishMapper dishMapper;
    private final ShopDishMapper shopDishMapper;
    private final ShopMapper shopMapper;
    private final OperationLogService operationLogService;

    public PageResult<DishVO> page(long page, long pageSize, String keyword, Integer status) {
        Page<Dish> pageRequest = new Page<>(Math.max(page, 1), Math.min(Math.max(pageSize, 1), 100));
        LambdaQueryWrapper<Dish> wrapper = Wrappers.lambdaQuery();
        wrapper.isNull(Dish::getDeletedAt);
        if (StringUtils.hasText(keyword)) {
            wrapper.like(Dish::getName, keyword.trim());
        }
        if (status != null) {
            wrapper.eq(Dish::getStatus, status);
        }
        wrapper.orderByDesc(Dish::getId);
        Page<Dish> result = dishMapper.selectPage(pageRequest, wrapper);

        List<Long> dishIds = result.getRecords().stream().map(Dish::getId).toList();
        Map<Long, Long> counts = countShopDish(dishIds);
        Map<Long, List<String>> shopNames = loadShopNames(dishIds);
        List<DishVO> records = result.getRecords().stream()
                .map(dish -> DishVO.from(
                        dish,
                        counts.getOrDefault(dish.getId(), 0L),
                        shopNames.getOrDefault(dish.getId(), List.of())))
                .toList();
        return PageResult.of(records, result.getTotal(), result.getCurrent(), result.getSize());
    }

    /**
     * 新增菜品：同时关联店铺并写入团购链接；同名菜品自动归入已有菜品。
     */
    public DishVO create(DishCreateRequest request) {
        Shop shop = shopMapper.selectOne(Wrappers.<Shop>lambdaQuery()
                .eq(Shop::getId, request.getShopId())
                .isNull(Shop::getDeletedAt));
        if (shop == null) {
            throw new BusinessException(ErrorCode.NOT_FOUND, "店铺不存在或已删除");
        }

        String name = request.getName().trim();
        Dish dish = findByName(name);
        if (dish == null) {
            dish = new Dish();
            dish.setName(name);
            dish.setCoverUrl(request.getCoverUrl().trim());
            dish.setStatus(request.getStatus() == null ? STATUS_ON : request.getStatus());
            try {
                dishMapper.insert(dish);
            } catch (DuplicateKeyException e) {
                dish = findByName(name);
                if (dish == null) {
                    throw new BusinessException(ErrorCode.CONFLICT, "菜品创建失败，请重试");
                }
            }
        }

        Long exists = shopDishMapper.selectCount(Wrappers.<ShopDish>lambdaQuery()
                .eq(ShopDish::getShopId, shop.getId())
                .eq(ShopDish::getDishId, dish.getId()));
        if (exists != null && exists > 0) {
            throw new BusinessException(ErrorCode.CONFLICT, "该菜品已在本店中，请勿重复录入");
        }

        ShopDish link = new ShopDish();
        link.setShopId(shop.getId());
        link.setDishId(dish.getId());
        link.setGrouponUrl(request.getGrouponUrl().trim());
        link.setStatus(STATUS_ON);
        shopDishMapper.insert(link);
        operationLogService.record("dish", "create", "dish", dish.getId(),
                Map.of("name", dish.getName(), "shopId", shop.getId()));
        return toVO(dish);
    }

    public DishVO update(Long id, DishSaveRequest request) {
        Dish dish = getExisting(id);
        String name = request.getName().trim();
        checkNameUnique(name, id);
        dish.setName(name);
        dish.setCoverUrl(request.getCoverUrl().trim());
        if (request.getStatus() != null) {
            dish.setStatus(request.getStatus());
        }
        try {
            dishMapper.updateById(dish);
        } catch (DuplicateKeyException e) {
            throw new BusinessException(ErrorCode.CONFLICT, "菜品名称已存在");
        }
        operationLogService.record("dish", "update", "dish", id, Map.of("name", dish.getName()));
        return toVO(dish);
    }

    public void updateStatus(Long id, Integer status) {
        if (status == null || (status != STATUS_ON && status != STATUS_OFF)) {
            throw new BusinessException(ErrorCode.BAD_REQUEST, "状态不合法");
        }
        getExisting(id);
        dishMapper.update(null, Wrappers.<Dish>lambdaUpdate()
                .eq(Dish::getId, id)
                .set(Dish::getStatus, status));
        operationLogService.record("dish", "status", "dish", id, Map.of("status", status));
    }

    public void delete(Long id) {
        getExisting(id);
        dishMapper.update(null, Wrappers.<Dish>lambdaUpdate()
                .eq(Dish::getId, id)
                .set(Dish::getDeletedAt, LocalDateTime.now()));
        operationLogService.record("dish", "delete", "dish", id, Map.of());
    }

    private Dish getExisting(Long id) {
        Dish dish = dishMapper.selectOne(Wrappers.<Dish>lambdaQuery()
                .eq(Dish::getId, id)
                .isNull(Dish::getDeletedAt));
        if (dish == null) {
            throw new BusinessException(ErrorCode.NOT_FOUND, "菜品不存在或已删除");
        }
        return dish;
    }

    private Dish findByName(String name) {
        return dishMapper.selectOne(Wrappers.<Dish>lambdaQuery()
                .eq(Dish::getName, name)
                .isNull(Dish::getDeletedAt)
                .last("LIMIT 1"));
    }

    private DishVO toVO(Dish dish) {
        long shopCount = countShopDish(List.of(dish.getId())).getOrDefault(dish.getId(), 0L);
        List<String> shopNames = loadShopNames(List.of(dish.getId())).getOrDefault(dish.getId(), List.of());
        return DishVO.from(dish, shopCount, shopNames);
    }

    private void checkNameUnique(String name, Long excludeId) {
        Long count = dishMapper.selectCount(Wrappers.<Dish>lambdaQuery()
                .eq(Dish::getName, name)
                .isNull(Dish::getDeletedAt)
                .ne(excludeId != null, Dish::getId, excludeId));
        if (count != null && count > 0) {
            throw new BusinessException(ErrorCode.CONFLICT, "菜品名称已存在");
        }
    }

    private Map<Long, Long> countShopDish(List<Long> dishIds) {
        Map<Long, Long> result = new HashMap<>();
        if (dishIds.isEmpty()) {
            return result;
        }
        for (Map<String, Object> row : shopDishMapper.countByDishIds(dishIds)) {
            Object dishId = row.get("dishId");
            Object count = row.get("cnt");
            if (dishId instanceof Number id && count instanceof Number value) {
                result.put(id.longValue(), value.longValue());
            }
        }
        return result;
    }

    private Map<Long, List<String>> loadShopNames(List<Long> dishIds) {
        Map<Long, List<String>> result = new HashMap<>();
        if (dishIds.isEmpty()) {
            return result;
        }
        for (Map<String, Object> row : shopDishMapper.selectShopNamesByDishIds(dishIds)) {
            Object dishId = row.get("dishId");
            Object shopName = row.get("shopName");
            if (dishId instanceof Number id && shopName instanceof String name) {
                result.computeIfAbsent(id.longValue(), key -> new ArrayList<>()).add(name);
            }
        }
        return result;
    }
}