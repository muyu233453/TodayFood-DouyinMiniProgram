package com.todayeat.module.store.repository;

import com.baomidou.mybatisplus.core.mapper.BaseMapper;
import com.todayeat.module.store.entity.ShopDishTag;
import org.apache.ibatis.annotations.Mapper;

/**
 * 店铺菜品标签数据访问。
 */
@Mapper
public interface ShopDishTagMapper extends BaseMapper<ShopDishTag> {
}