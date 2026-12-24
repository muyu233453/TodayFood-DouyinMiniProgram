package com.todayeat.module.tutorial.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.Data;

/**
 * 审核驳回 / 下架原因请求。
 */
@Data
public class ReviewReasonRequest {

    @NotBlank(message = "请填写原因")
    @Size(max = 255, message = "原因不能超过 255 个字符")
    private String reason;
}