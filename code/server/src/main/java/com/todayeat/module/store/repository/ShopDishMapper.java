package com.todayeat.module.store.repository;

import com.baomidou.mybatisplus.core.mapper.BaseMapper;
import com.todayeat.module.store.entity.ShopDish;
import org.apache.ibatis.annotations.Mapper;
import org.apache.ibatis.annotations.Param;
import org.apache.ibatis.annotations.Select;

import java.util.List;
import java.util.Map;

/**
 * 店铺菜品数据访问。
 */
@Mapper
public interface ShopDishMapper extends BaseMapper<ShopDish> {

    /**
     * 统计未被删除店铺下的菜品关联数量。
     */
    @Select("""
            <script>
            SELECT sd.dish_id AS dishId, COUNT(*) AS cnt
            FROM shop_dish sd
            JOIN shop s ON s.id = sd.shop_id AND s.deleted_at IS NULL
            WHERE sd.dish_id IN
            <foreach collection="dishIds" item="id" open="(" separator="," close=")">#{id}</foreach>
            GROUP BY sd.dish_id
            </script>
            """)
    List<Map<String, Object>> countByDishIds(@Param("dishIds") List<Long> dishIds);

    /**
     * 查询菜品关联的店铺名称（仅未删除店铺）。
     */
    @Select("""
            <script>
            SELECT sd.dish_id AS dishId, s.name AS shopName
            FROM shop_dish sd
            JOIN shop s ON s.id = sd.shop_id AND s.deleted_at IS NULL
            WHERE sd.dish_id IN
            <foreach collection="dishIds" item="id" open="(" separator="," close=")">#{id}</foreach>
            ORDER BY s.id
            </script>
            """)
    List<Map<String, Object>> selectShopNamesByDishIds(@Param("dishIds") List<Long> dishIds);
}