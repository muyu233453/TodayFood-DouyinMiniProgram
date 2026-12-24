package com.todayeat.module.store.dto;

import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import lombok.Data;

import java.math.BigDecimal;

/**
 * 新增 / 编辑店铺请求。
 * <p>分类与区域暂由后端使用默认值，后续基础数据模块上线后开放选择。</p>
 */
@Data
public class ShopSaveRequest {

    @NotBlank(message = "请输入店铺名称")
    @Size(max = 80, message = "店铺名称不能超过 80 个字符")
    private String name;

    @NotBlank(message = "请上传店铺封面")
    @Size(max = 512, message = "封面地址过长")
    @Pattern(regexp = "^https?://.+", message = "封面地址格式不正确")
    private String coverUrl;

    @NotBlank(message = "请输入详细地址")
    @Size(max = 255, message = "详细地址不能超过 255 个字符")
    private String address;

    @NotNull(message = "请输入经度")
    @DecimalMin(value = "-180", message = "经度范围不正确")
    @DecimalMax(value = "180", message = "经度范围不正确")
    @Digits(integer = 3, fraction = 7, message = "经度最多 7 位小数")
    private BigDecimal longitude;

    @NotNull(message = "请输入纬度")
    @DecimalMin(value = "-90", message = "纬度范围不正确")
    @DecimalMax(value = "90", message = "纬度范围不正确")
    @Digits(integer = 2, fraction = 7, message = "纬度最多 7 位小数")
    private BigDecimal latitude;

    @Size(max = 1024, message = "团购链接过长")
    @Pattern(regexp = "^$|^https?://.+", message = "团购链接格式不正确")
    private String grouponShopUrl;

    @Min(value = 1, message = "状态不合法")
    @Max(value = 2, message = "状态不合法")
    private Integer status;
}