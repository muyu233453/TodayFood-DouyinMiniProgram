package com.todayeat.module.customshop.repository;

import com.baomidou.mybatisplus.core.mapper.BaseMapper;
import com.todayeat.module.customshop.entity.CustomShop;
import org.apache.ibatis.annotations.Mapper;

/**
 * 自定义卡池数据访问。
 */
@Mapper
public interface CustomShopMapper extends BaseMapper<CustomShop> {
}