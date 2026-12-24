package com.todayeat.module.tutorial.repository;

import com.baomidou.mybatisplus.core.mapper.BaseMapper;
import com.todayeat.module.tutorial.entity.Tutorial;
import org.apache.ibatis.annotations.Mapper;

/**
 * 教程数据访问。
 */
@Mapper
public interface TutorialMapper extends BaseMapper<Tutorial> {
}