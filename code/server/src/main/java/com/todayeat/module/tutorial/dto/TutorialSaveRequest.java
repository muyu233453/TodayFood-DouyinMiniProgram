package com.todayeat.module.tutorial.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import lombok.Data;

/**
 * 教程素材新增 / 编辑请求。
 */
@Data
public class TutorialSaveRequest {

    @NotBlank(message = "请输入教程标题")
    @Size(max = 100, message = "标题不能超过 100 个字符")
    private String title;

    @NotBlank(message = "请上传教程视频")
    @Size(max = 1024, message = "视频地址过长")
    @Pattern(regexp = "^https?://.+", message = "视频地址格式不正确")
    private String videoUrl;

    @NotBlank(message = "请上传教程封面")
    @Size(max = 512, message = "封面地址过长")
    @Pattern(regexp = "^https?://.+", message = "封面地址格式不正确")
    private String coverUrl;

    @NotBlank(message = "请输入菜品名称")
    @Size(max = 60, message = "菜品名称不能超过 60 个字符")
    private String dishName;
}