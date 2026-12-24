package com.todayeat.module.useradmin.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.Data;

/**
 * 封禁用户请求。
 */
@Data
public class UserBanRequest {

    @NotBlank(message = "请填写封禁原因")
    @Size(max = 255, message = "封禁原因不能超过 255 个字符")
    private String reason;
}