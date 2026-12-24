package com.todayeat.module.tutorial.entity;

import com.baomidou.mybatisplus.annotation.IdType;
import com.baomidou.mybatisplus.annotation.TableId;
import com.baomidou.mybatisplus.annotation.TableName;
import lombok.Data;

import java.time.LocalDateTime;

/**
 * 教程（A6 / A7 / U3）。
 */
@Data
@TableName("tutorial")
public class Tutorial {

    @TableId(type = IdType.AUTO)
    private Long id;

    private Long cookingDishId;

    /** 作者；运营素材为空 */
    private Long authorId;

    /** 1 用户发布，2 运营素材 */
    private Integer source;

    private String title;

    private String coverUrl;

    private String videoUrl;

    private Integer durationSeconds;

    /** 0 待审核，1 已通过，2 已驳回，3 已下架，4 已删除 */
    private Integer status;

    private String rejectReason;

    private String offlineReason;

    private Long reviewedBy;

    private LocalDateTime reviewedAt;

    private LocalDateTime publishedAt;

    private LocalDateTime deletedAt;

    private LocalDateTime createdAt;

    private LocalDateTime updatedAt;
}