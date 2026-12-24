package com.todayeat.module.tutorial.controller;

import com.todayeat.common.api.ApiResponse;
import com.todayeat.common.api.PageResult;
import com.todayeat.module.tutorial.dto.ReviewReasonRequest;
import com.todayeat.module.tutorial.dto.TutorialVO;
import com.todayeat.module.tutorial.service.TutorialService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

/**
 * 视频审核接口（A7）。
 */
@RestController
@RequestMapping("/api/admin/reviews")
@RequiredArgsConstructor
public class ReviewController {

    private final TutorialService tutorialService;

    @GetMapping
    public ApiResponse<PageResult<TutorialVO>> page(
            @RequestParam(defaultValue = "1") long page,
            @RequestParam(defaultValue = "20") long pageSize,
            @RequestParam(required = false) Integer status) {
        return ApiResponse.ok(tutorialService.pageReviews(page, pageSize, status));
    }

    @PostMapping("/{tutorialId}/approve")
    public ApiResponse<Void> approve(@PathVariable Long tutorialId) {
        tutorialService.approve(tutorialId);
        return ApiResponse.ok();
    }

    @PostMapping("/{tutorialId}/reject")
    public ApiResponse<Void> reject(@PathVariable Long tutorialId,
                                    @Valid @RequestBody ReviewReasonRequest request) {
        tutorialService.reject(tutorialId, request.getReason());
        return ApiResponse.ok();
    }

    @PostMapping("/{tutorialId}/offline")
    public ApiResponse<Void> offline(@PathVariable Long tutorialId,
                                     @Valid @RequestBody ReviewReasonRequest request) {
        tutorialService.offline(tutorialId, request.getReason());
        return ApiResponse.ok();
    }
}