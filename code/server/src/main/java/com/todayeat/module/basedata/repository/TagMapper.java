package com.todayeat.module.basedata.repository;

import com.baomidou.mybatisplus.core.mapper.BaseMapper;
import com.todayeat.module.basedata.entity.Tag;
import org.apache.ibatis.annotations.Mapper;

/**
 * 标签词条数据访问。
 */
@Mapper
public interface TagMapper extends BaseMapper<Tag> {
}