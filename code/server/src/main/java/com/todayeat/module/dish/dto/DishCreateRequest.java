package com.todayeat.module.dish.dto;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import lombok.Data;

/**
 * 新增点单菜品请求：同时录入所属店铺与团购链接。
 */
@Data
public class DishCreateRequest {

    @NotBlank(message = "请输入菜品名称")
    @Size(max = 60, message = "菜品名称不能超过 60 个字符")
    private String name;

    @NotBlank(message = "请上传菜品封面")
    @Size(max = 512, message = "封面地址过长")
    @Pattern(regexp = "^https?://.+", message = "封面地址格式不正确")
    private String coverUrl;

    @Min(value = 1, message = "状态不合法")
    @Max(value = 2, message = "状态不合法")
    private Integer status;

    @NotNull(message = "请选择所属店铺")
    private Long shopId;

    @NotBlank(message = "请填写团购链接")
    @Size(max = 1024, message = "团购链接过长")
    @Pattern(regexp = "^https?://.+", message = "团购链接格式不正确")
    private String grouponUrl;
}