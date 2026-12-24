package com.todayeat.module.auditlog.repository;

import com.baomidou.mybatisplus.core.mapper.BaseMapper;
import com.todayeat.module.auditlog.entity.OperationLog;
import org.apache.ibatis.annotations.Mapper;

/**
 * 操作日志数据访问。
 */
@Mapper
public interface OperationLogMapper extends BaseMapper<OperationLog> {
}