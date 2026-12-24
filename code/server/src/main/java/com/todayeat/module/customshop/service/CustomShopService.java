package com.todayeat.module.customshop.service;

import com.baomidou.mybatisplus.core.toolkit.Wrappers;
import com.todayeat.common.error.BusinessException;
import com.todayeat.common.error.ErrorCode;
import com.todayeat.module.customshop.dto.CustomShopSaveRequest;
import com.todayeat.module.customshop.dto.CustomShopVO;
import com.todayeat.module.customshop.entity.CustomShop;
import com.todayeat.module.customshop.repository.CustomShopMapper;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.util.StringUtils;

import java.time.LocalDateTime;
import java.util.List;

/**
 * 用户自定义卡池：仅归属于某个小程序用户，不进入管理端店铺汇总池。
 */
@Service
@RequiredArgsConstructor
public class CustomShopService {

    private final CustomShopMapper customShopMapper;

    public List<CustomShopVO> list(Long userId) {
        return customShopMapper.selectList(Wrappers.<CustomShop>lambdaQuery()
                .eq(CustomShop::getUserId, userId)
                .isNull(CustomShop::getDeletedAt)
                .orderByDesc(CustomShop::getId))
                .stream()
                .map(CustomShopVO::from)
                .toList();
    }

    /** 供抽取合并使用：返回当前用户全部有效自定义店铺实体 */
    public List<CustomShop> listActive(Long userId) {
        return customShopMapper.selectList(Wrappers.<CustomShop>lambdaQuery()
                .eq(CustomShop::getUserId, userId)
                .isNull(CustomShop::getDeletedAt));
    }

    public CustomShopVO create(Long userId, CustomShopSaveRequest request) {
        CustomShop shop = new CustomShop();
        shop.setUserId(userId);
        shop.setName(request.name().trim());
        shop.setAddress(trimToNull(request.address()));
        shop.setRemark(trimToNull(request.remark()));
        customShopMapper.insert(shop);
        return CustomShopVO.from(shop);
    }

    public void delete(Long userId, Long id) {
        CustomShop shop = customShopMapper.selectOne(Wrappers.<CustomShop>lambdaQuery()
                .eq(CustomShop::getId, id)
                .eq(CustomShop::getUserId, userId)
                .isNull(CustomShop::getDeletedAt));
        if (shop == null) {
            throw new BusinessException(ErrorCode.NOT_FOUND, "店铺不存在或已删除");
        }
        customShopMapper.update(null, Wrappers.<CustomShop>lambdaUpdate()
                .eq(CustomShop::getId, id)
                .set(CustomShop::getDeletedAt, LocalDateTime.now()));
    }

    private String trimToNull(String value) {
        return StringUtils.hasText(value) ? value.trim() : null;
    }
}