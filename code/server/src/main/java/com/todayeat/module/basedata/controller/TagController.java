package com.todayeat.module.basedata.controller;

import com.todayeat.common.api.ApiResponse;
import com.todayeat.module.basedata.dto.TagCreateRequest;
import com.todayeat.module.basedata.dto.TagVO;
import com.todayeat.module.basedata.service.TagService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

/**
 * 标签词条接口。
 */
@RestController
@RequestMapping("/api/admin/tags")
@RequiredArgsConstructor
public class TagController {

    private final TagService tagService;

    @GetMapping
    public ApiResponse<List<TagVO>> list() {
        return ApiResponse.ok(tagService.listEnabled());
    }

    @PostMapping
    public ApiResponse<TagVO> create(@Valid @RequestBody TagCreateRequest request) {
        return ApiResponse.ok(tagService.create(request.getName()));
    }
}