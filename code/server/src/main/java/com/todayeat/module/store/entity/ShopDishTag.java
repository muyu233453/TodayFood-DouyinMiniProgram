package com.todayeat.module.store.entity;

import com.baomidou.mybatisplus.annotation.IdType;
import com.baomidou.mybatisplus.annotation.TableId;
import com.baomidou.mybatisplus.annotation.TableName;
import lombok.Data;

import java.time.LocalDateTime;

/**
 * 店铺菜品标签关联：按“店铺 + 菜品”粒度生效。
 */
@Data
@TableName("shop_dish_tag")
public class ShopDishTag {

    @TableId(type = IdType.AUTO)
    private Long id;

    private Long shopDishId;

    private Long tagId;

    private LocalDateTime createdAt;
}