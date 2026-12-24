package com.todayeat.module.auditlog.entity;

import com.baomidou.mybatisplus.annotation.IdType;
import com.baomidou.mybatisplus.annotation.TableId;
import com.baomidou.mybatisplus.annotation.TableName;
import lombok.Data;

import java.time.LocalDateTime;

/**
 * 后台操作日志（A9），只读，不提供修改与删除入口。
 */
@Data
@TableName("operation_log")
public class OperationLog {

    @TableId(type = IdType.AUTO)
    private Long id;

    /** 操作人后台账号 ID，账号删除后置空 */
    private Long adminId;

    /** 操作人显示名称快照 */
    private String adminName;

    /** 业务模块：auth / account / user / shop / shop_dish / dish / tutorial / review */
    private String module;

    /** 动作：login / create / update / status / delete / ban / unban / reset_password / approve / reject / offline */
    private String action;

    /** 目标类型 */
    private String targetType;

    /** 目标 ID */
    private Long targetId;

    /** 结果：1 成功，0 失败 */
    private Integer result;

    /** 结构化详情（JSON），不包含密码与令牌 */
    private String detail;

    /** 操作来源 IP */
    private String ip;

    private LocalDateTime createdAt;
}