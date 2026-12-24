package com.todayeat.module.tutorial.dto;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import lombok.Data;

/**
 * 教程素材上线 / 下线请求。
 */
@Data
public class TutorialStatusRequest {

    /** 1 上线，3 下线 */
    @NotNull(message = "请选择状态")
    @Min(value = 1, message = "状态不合法")
    @Max(value = 3, message = "状态不合法")
    private Integer status;

    @Size(max = 255, message = "下线原因不能超过 255 个字符")
    private String reason;
}