package com.todayeat.module.location.dto;

import java.math.BigDecimal;

/**
 * 逆地理定位结果。
 */
public record LocationVO(
        String city,
        String district,
        String address,
        String adcode,
        BigDecimal longitude,
        BigDecimal latitude
) {
}