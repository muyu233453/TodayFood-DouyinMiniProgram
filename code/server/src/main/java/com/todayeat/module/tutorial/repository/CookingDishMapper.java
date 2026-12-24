package com.todayeat.module.tutorial.repository;

import com.baomidou.mybatisplus.core.mapper.BaseMapper;
import com.todayeat.module.tutorial.entity.CookingDish;
import org.apache.ibatis.annotations.Mapper;
import org.apache.ibatis.annotations.Param;
import org.apache.ibatis.annotations.Select;

import java.util.List;
import java.util.Map;

/**
 * 制作菜品数据访问。
 */
@Mapper
public interface CookingDishMapper extends BaseMapper<CookingDish> {

    /** 批量查询制作菜品的标签词条（仅启用词条），供智能筛选使用。 */
    @Select("""
            <script>
            SELECT cdt.cooking_dish_id AS dishId, t.name AS tagName
            FROM cooking_dish_tag cdt
            JOIN tag t ON t.id = cdt.tag_id AND t.status = 1
            WHERE cdt.cooking_dish_id IN
            <foreach collection="dishIds" item="id" open="(" separator="," close=")">#{id}</foreach>
            ORDER BY cdt.cooking_dish_id, t.sort_order
            </script>
            """)
    List<Map<String, Object>> selectTagNamesByDishIds(@Param("dishIds") List<Long> dishIds);
}