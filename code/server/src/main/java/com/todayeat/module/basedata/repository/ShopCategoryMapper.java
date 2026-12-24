package com.todayeat.module.basedata.repository;

import com.baomidou.mybatisplus.core.mapper.BaseMapper;
import com.todayeat.module.basedata.entity.ShopCategory;
import org.apache.ibatis.annotations.Mapper;

/**
 * 店铺分类数据访问。
 */
@Mapper
public interface ShopCategoryMapper extends BaseMapper<ShopCategory> {
}