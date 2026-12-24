package com.todayeat.module.basedata.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.Data;

/**
 * 新建标签请求。
 */
@Data
public class TagCreateRequest {

    @NotBlank(message = "请输入标签名称")
    @Size(max = 30, message = "标签名称不能超过 30 个字符")
    private String name;
}