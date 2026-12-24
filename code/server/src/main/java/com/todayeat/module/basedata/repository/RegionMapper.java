package com.todayeat.module.basedata.repository;

import com.baomidou.mybatisplus.core.mapper.BaseMapper;
import com.todayeat.module.basedata.entity.Region;
import org.apache.ibatis.annotations.Mapper;

/**
 * 区域数据访问。
 */
@Mapper
public interface RegionMapper extends BaseMapper<Region> {
}