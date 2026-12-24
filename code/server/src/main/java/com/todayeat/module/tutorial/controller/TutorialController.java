package com.todayeat.module.tutorial.controller;

import com.todayeat.common.api.ApiResponse;
import com.todayeat.common.api.PageResult;
import com.todayeat.module.tutorial.dto.TutorialSaveRequest;
import com.todayeat.module.tutorial.dto.TutorialStatusRequest;
import com.todayeat.module.tutorial.dto.TutorialVO;
import com.todayeat.module.tutorial.service.TutorialService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

/**
 * 教程素材接口（A6）。
 */
@RestController
@RequestMapping("/api/admin/tutorials")
@RequiredArgsConstructor
public class TutorialController {

    private final TutorialService tutorialService;

    @GetMapping
    public ApiResponse<PageResult<TutorialVO>> page(
            @RequestParam(defaultValue = "1") long page,
            @RequestParam(defaultValue = "20") long pageSize,
            @RequestParam(required = false) Integer status,
            @RequestParam(required = false) String keyword) {
        return ApiResponse.ok(tutorialService.pageAdmin(page, pageSize, status, keyword));
    }

    @PostMapping
    public ApiResponse<TutorialVO> create(@Valid @RequestBody TutorialSaveRequest request) {
        return ApiResponse.ok(tutorialService.create(request));
    }

    @PutMapping("/{id}")
    public ApiResponse<TutorialVO> update(@PathVariable Long id, @Valid @RequestBody TutorialSaveRequest request) {
        return ApiResponse.ok(tutorialService.update(id, request));
    }

    @PutMapping("/{id}/status")
    public ApiResponse<Void> updateStatus(@PathVariable Long id,
                                          @Valid @RequestBody TutorialStatusRequest request) {
        tutorialService.updateStatus(id, request.getStatus(), request.getReason());
        return ApiResponse.ok();
    }

    @DeleteMapping("/{id}")
    public ApiResponse<Void> delete(@PathVariable Long id) {
        tutorialService.delete(id);
        return ApiResponse.ok();
    }
}