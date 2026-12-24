package com.todayeat.module.tutorial.dto;

import com.todayeat.module.tutorial.entity.Tutorial;

import java.time.LocalDateTime;

/**
 * 教程列表项（管理端与审核端共用）。
 */
public record TutorialVO(
        Long id,
        String title,
        String coverUrl,
        String videoUrl,
        Long cookingDishId,
        String dishName,
        Integer source,
        Integer status,
        String rejectReason,
        String offlineReason,
        Long authorId,
        String authorName,
        Integer durationSeconds,
        LocalDateTime publishedAt,
        LocalDateTime reviewedAt,
        LocalDateTime createdAt
) {

    public static TutorialVO from(Tutorial tutorial, String dishName, String authorName) {
        return new TutorialVO(
                tutorial.getId(),
                tutorial.getTitle(),
                tutorial.getCoverUrl(),
                tutorial.getVideoUrl(),
                tutorial.getCookingDishId(),
                dishName,
                tutorial.getSource(),
                tutorial.getStatus(),
                tutorial.getRejectReason(),
                tutorial.getOfflineReason(),
                tutorial.getAuthorId(),
                authorName,
                tutorial.getDurationSeconds(),
                tutorial.getPublishedAt(),
                tutorial.getReviewedAt(),
                tutorial.getCreatedAt()
        );
    }
}