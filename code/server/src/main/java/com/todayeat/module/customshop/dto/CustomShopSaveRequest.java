package com.todayeat.module.customshop.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

/**
 * 新增自定义卡池店铺请求。
 */
public record CustomShopSaveRequest(
        @NotBlank(message = "店铺名称不能为空")
        @Size(max = 100, message = "店铺名称过长")
        String name,

        @Size(max = 255, message = "地址过长")
        String address,

        @Size(max = 255, message = "备注过长")
        String remark
) {
}