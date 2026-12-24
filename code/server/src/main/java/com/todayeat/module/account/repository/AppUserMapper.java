package com.todayeat.module.account.repository;

import com.baomidou.mybatisplus.core.mapper.BaseMapper;
import com.todayeat.module.account.entity.AppUser;
import org.apache.ibatis.annotations.Mapper;

/**
 * 用户端账号数据访问。
 */
@Mapper
public interface AppUserMapper extends BaseMapper<AppUser> {
}