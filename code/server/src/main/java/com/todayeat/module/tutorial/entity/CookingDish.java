package com.todayeat.module.tutorial.entity;

import com.baomidou.mybatisplus.annotation.IdType;
import com.baomidou.mybatisplus.annotation.TableId;
import com.baomidou.mybatisplus.annotation.TableName;
import lombok.Data;

import java.time.LocalDateTime;

/**
 * 制作菜品池（A6 / S1）。
 */
@Data
@TableName("cooking_dish")
public class CookingDish {

    @TableId(type = IdType.AUTO)
    private Long id;

    private String name;

    private String coverUrl;

    /** 1 正常，2 停用 */
    private Integer status;

    private LocalDateTime deletedAt;

    private LocalDateTime createdAt;

    private LocalDateTime updatedAt;
}