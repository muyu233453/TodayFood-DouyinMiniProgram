package com.todayeat.module.store.entity;

import com.baomidou.mybatisplus.annotation.IdType;
import com.baomidou.mybatisplus.annotation.TableId;
import com.baomidou.mybatisplus.annotation.TableName;
import lombok.Data;

import java.time.LocalDateTime;

/**
 * 店铺菜品关联（A3），团购链接挂在关联条目上。
 */
@Data
@TableName("shop_dish")
public class ShopDish {

    @TableId(type = IdType.AUTO)
    private Long id;

    private Long shopId;

    private Long dishId;

    /** 团购链接，必填 */
    private String grouponUrl;

    /** 1 上架，2 下架 */
    private Integer status;

    private LocalDateTime createdAt;

    private LocalDateTime updatedAt;
}