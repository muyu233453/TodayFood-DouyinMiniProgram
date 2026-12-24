package com.todayeat.module.draw.dto;

import com.todayeat.module.tutorial.dto.TutorialVO;

import java.util.List;

/**
 * 做饭抽取结果：随机抽中一个制作菜品及其全部可观看教程。
 */
public record CookDrawResult(
        Long dishId,
        String dishName,
        List<TutorialVO> tutorials,
        int totalTutorials,
        String emptyReason,
        String explanation
) {
}
