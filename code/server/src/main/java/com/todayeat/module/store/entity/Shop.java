package com.todayeat.module.store.entity;

import com.baomidou.mybatisplus.annotation.IdType;
import com.baomidou.mybatisplus.annotation.TableId;
import com.baomidou.mybatisplus.annotation.TableName;
import lombok.Data;

import java.math.BigDecimal;
import java.time.LocalDateTime;

/**
 * 店铺（A3）。
 */
@Data
@TableName("shop")
public class Shop {

    @TableId(type = IdType.AUTO)
    private Long id;

    private String name;

    private String coverUrl;

    private Long categoryId;

    private Long regionId;

    private String address;

    /** 用户端定位城市，由上报写入，管理端按城市汇总查看 */
    private String city;

    /** 高德 POI 唯一标识，扫描去重 */
    private String poiId;

    private BigDecimal longitude;

    private BigDecimal latitude;

    /** 抖音团购店铺页链接，可选 */
    private String grouponShopUrl;

    /** 1 上架，2 下架 */
    private Integer status;

    /** 汇总池处理状态：0 未处理，1 已处理 */
    private Integer reviewStatus;

    private LocalDateTime deletedAt;

    private Long createdBy;

    private LocalDateTime createdAt;

    private LocalDateTime updatedAt;
}