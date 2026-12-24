package com.todayeat.module.adminauth.repository;

import com.baomidou.mybatisplus.core.mapper.BaseMapper;
import com.todayeat.module.adminauth.entity.AdminUser;
import org.apache.ibatis.annotations.Mapper;

/**
 * 后台账号数据访问。
 */
@Mapper
public interface AdminUserMapper extends BaseMapper<AdminUser> {
}