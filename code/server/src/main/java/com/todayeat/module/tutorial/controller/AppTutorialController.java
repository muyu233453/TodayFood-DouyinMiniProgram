package com.todayeat.module.tutorial.controller;

import com.todayeat.common.api.ApiResponse;
import com.todayeat.common.api.PageResult;
import com.todayeat.common.security.SecurityUtils;
import com.todayeat.module.tutorial.dto.TutorialSaveRequest;
import com.todayeat.module.tutorial.dto.TutorialVO;
import com.todayeat.module.tutorial.service.TutorialService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

/**
 * 用户端教程接口（U3）：浏览已通过教程、发布待审核教程。
 */
@RestController
@RequestMapping("/api/app/tutorials")
@RequiredArgsConstructor
public class AppTutorialController {

    private final TutorialService tutorialService;

    /** 视频页列表：仅已通过教程，可按标题搜索 */
    @GetMapping
    public ApiResponse<PageResult<TutorialVO>> list(@RequestParam(defaultValue = "1") long page,
                                                    @RequestParam(defaultValue = "20") long pageSize,
                                                    @RequestParam(required = false) String keyword) {
        return ApiResponse.ok(tutorialService.pageApp(page, pageSize, keyword));
    }

    /** 用户发布教程：进入待审核 */
    @PostMapping
    @PreAuthorize("hasRole('USER')")
    public ApiResponse<TutorialVO> publish(@Valid @RequestBody TutorialSaveRequest request) {
        return ApiResponse.ok(tutorialService.createUserTutorial(SecurityUtils.currentUserId(), request));
    }
}