package com.todayeat.module.customshop.entity;

import com.baomidou.mybatisplus.annotation.IdType;
import com.baomidou.mybatisplus.annotation.TableId;
import com.baomidou.mybatisplus.annotation.TableName;
import lombok.Data;

import java.time.LocalDateTime;

/**
 * 用户自定义卡池店铺（用户私有，不进入管理端店铺汇总池）。
 */
@Data
@TableName("custom_shop")
public class CustomShop {

    @TableId(type = IdType.AUTO)
    private Long id;

    /** 所属小程序用户 ID */
    private Long userId;

    private String name;

    private String address;

    private String remark;

    private LocalDateTime deletedAt;

    private LocalDateTime createdAt;

    private LocalDateTime updatedAt;
}