package com.todayeat.module.location.service;

import com.todayeat.common.error.BusinessException;
import com.todayeat.common.error.ErrorCode;
import com.todayeat.infra.map.AmapGeocodeClient;
import com.todayeat.module.location.dto.LocationVO;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;

/**
 * 位置服务：逆地理定位。
 */
@Service
@RequiredArgsConstructor
public class LocationService {

    private final AmapGeocodeClient amapGeocodeClient;

    public LocationVO reverse(BigDecimal longitude, BigDecimal latitude) {
        if (longitude == null || latitude == null) {
            throw new BusinessException(ErrorCode.BAD_REQUEST, "缺少定位坐标");
        }
        if (longitude.abs().compareTo(BigDecimal.valueOf(180)) > 0
                || latitude.abs().compareTo(BigDecimal.valueOf(90)) > 0) {
            throw new BusinessException(ErrorCode.BAD_REQUEST, "定位坐标不合法");
        }
        AmapGeocodeClient.RegeocodeResult result = amapGeocodeClient.reverse(longitude, latitude);
        return new LocationVO(result.city(), result.district(), result.address(), result.adcode(),
                longitude, latitude);
    }
}