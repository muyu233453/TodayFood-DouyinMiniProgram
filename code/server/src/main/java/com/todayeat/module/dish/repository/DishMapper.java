package com.todayeat.module.dish.repository;

import com.baomidou.mybatisplus.core.mapper.BaseMapper;
import com.todayeat.module.dish.entity.Dish;
import org.apache.ibatis.annotations.Mapper;

/**
 * 点餐菜品数据访问。
 */
@Mapper
public interface DishMapper extends BaseMapper<Dish> {
}