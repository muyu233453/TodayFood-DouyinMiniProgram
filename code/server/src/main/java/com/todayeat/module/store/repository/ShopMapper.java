package com.todayeat.module.store.repository;

import com.baomidou.mybatisplus.core.mapper.BaseMapper;
import com.todayeat.module.store.entity.Shop;
import org.apache.ibatis.annotations.Mapper;

/**
 * 店铺数据访问。
 */
@Mapper
public interface ShopMapper extends BaseMapper<Shop> {
}