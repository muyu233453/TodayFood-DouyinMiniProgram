package com.todayeat.infra.map;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.todayeat.common.error.BusinessException;
import com.todayeat.common.error.ErrorCode;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.ResponseEntity;
import org.springframework.stereotype.Component;
import org.springframework.util.StringUtils;
import org.springframework.web.client.RestClientException;
import org.springframework.web.client.RestTemplate;
import org.springframework.web.util.UriComponentsBuilder;

import java.math.BigDecimal;

/**
 * 高德 Web 服务逆地理编码：经纬度转换为城市、区县与地址。
 */
@Component
public class AmapGeocodeClient {

    private static final String REGEO_URL = "https://restapi.amap.com/v3/geocode/regeo";

    private final RestTemplate restTemplate;
    private final ObjectMapper objectMapper;
    private final String amapKey;

    public AmapGeocodeClient(@Value("${app.map.amap-key:}") String amapKey, ObjectMapper objectMapper) {
        this.amapKey = amapKey;
        this.objectMapper = objectMapper;
        org.springframework.http.client.SimpleClientHttpRequestFactory factory =
                new org.springframework.http.client.SimpleClientHttpRequestFactory();
        factory.setConnectTimeout(3000);
        factory.setReadTimeout(5000);
        this.restTemplate = new RestTemplate(factory);
    }

    public RegeocodeResult reverse(BigDecimal longitude, BigDecimal latitude) {
        if (!StringUtils.hasText(amapKey)) {
            throw new BusinessException(ErrorCode.INTERNAL_ERROR, "地图服务未配置，请联系管理员");
        }
        String url = UriComponentsBuilder.fromHttpUrl(REGEO_URL)
                .queryParam("key", amapKey)
                .queryParam("location", longitude.toPlainString() + "," + latitude.toPlainString())
                .queryParam("extensions", "base")
                .build()
                .toUriString();
        try {
            ResponseEntity<String> response = restTemplate.getForEntity(url, String.class);
            JsonNode root = objectMapper.readTree(response.getBody());
            if (!"1".equals(root.path("status").asText())) {
                throw new BusinessException(ErrorCode.INTERNAL_ERROR, "定位解析失败，请稍后重试");
            }
            JsonNode regeocode = root.path("regeocode");
            JsonNode component = regeocode.path("addressComponent");
            String city = text(component.path("city"));
            if (!StringUtils.hasText(city)) {
                city = text(component.path("province"));
            }
            return new RegeocodeResult(
                    city,
                    text(component.path("district")),
                    text(regeocode.path("formatted_address")),
                    text(component.path("adcode"))
            );
        } catch (RestClientException e) {
            throw new BusinessException(ErrorCode.INTERNAL_ERROR, "定位服务暂时不可用，请稍后重试");
        } catch (Exception e) {
            if (e instanceof BusinessException businessException) {
                throw businessException;
            }
            throw new BusinessException(ErrorCode.INTERNAL_ERROR, "定位解析失败，请稍后重试");
        }
    }

    private String text(JsonNode node) {
        if (node == null || node.isMissingNode() || node.isNull() || node.isArray()) {
            return "";
        }
        return node.asText("");
    }

    /**
     * 逆地理结果：城市、区县、详细地址、行政区划编码。
     */
    public record RegeocodeResult(String city, String district, String address, String adcode) {
    }
}