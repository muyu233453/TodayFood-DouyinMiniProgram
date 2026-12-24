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
import java.util.ArrayList;
import java.util.List;

/**
 * 高德 Web 服务周边搜索：按坐标与半径扫描附近餐饮 POI。
 */
@Component
public class AmapPlaceClient {

    private static final String AROUND_URL = "https://restapi.amap.com/v3/place/around";
    /** 高德餐饮服务类型编码 */
    private static final String TYPE_DINING = "050000";
    private static final int PAGE_SIZE = 25;

    private final RestTemplate restTemplate;
    private final ObjectMapper objectMapper;
    private final String amapKey;

    public AmapPlaceClient(@Value("${app.map.amap-key:}") String amapKey, ObjectMapper objectMapper) {
        this.amapKey = amapKey;
        this.objectMapper = objectMapper;
        org.springframework.http.client.SimpleClientHttpRequestFactory factory =
                new org.springframework.http.client.SimpleClientHttpRequestFactory();
        factory.setConnectTimeout(3000);
        factory.setReadTimeout(5000);
        this.restTemplate = new RestTemplate(factory);
    }

    /**
     * 扫描坐标附近餐饮 POI，最多返回 maxCount 家，按距离升序。
     */
    public List<PlaceResult> around(BigDecimal longitude, BigDecimal latitude, int radiusMeters, int maxCount) {
        if (!StringUtils.hasText(amapKey)) {
            throw new BusinessException(ErrorCode.EXTERNAL_SERVICE_ERROR, "地图服务未配置，请联系管理员");
        }
        int limit = Math.max(1, Math.min(maxCount, 100));
        int totalPages = (int) Math.ceil((double) limit / PAGE_SIZE);
        List<PlaceResult> result = new ArrayList<>();
        for (int page = 1; page <= totalPages && result.size() < limit; page++) {
            fetchPage(longitude, latitude, radiusMeters, page, result, limit);
        }
        return result;
    }

    private void fetchPage(BigDecimal longitude, BigDecimal latitude, int radiusMeters,
                           int page, List<PlaceResult> result, int limit) {
        String url = UriComponentsBuilder.fromHttpUrl(AROUND_URL)
                .queryParam("key", amapKey)
                .queryParam("location", longitude.toPlainString() + "," + latitude.toPlainString())
                .queryParam("types", TYPE_DINING)
                .queryParam("radius", radiusMeters)
                .queryParam("offset", PAGE_SIZE)
                .queryParam("page", page)
                .queryParam("extensions", "all")
                .build()
                .toUriString();
        try {
            ResponseEntity<String> response = restTemplate.getForEntity(url, String.class);
            JsonNode root = objectMapper.readTree(response.getBody());
            if (!"1".equals(root.path("status").asText())) {
                throw new BusinessException(ErrorCode.EXTERNAL_SERVICE_ERROR, "周边扫描失败，请稍后重试");
            }
            JsonNode pois = root.path("pois");
            for (JsonNode poi : pois) {
                if (result.size() >= limit) {
                    return;
                }
                PlaceResult place = parse(poi);
                if (place != null) {
                    result.add(place);
                }
            }
        } catch (RestClientException e) {
            throw new BusinessException(ErrorCode.EXTERNAL_SERVICE_ERROR, "周边扫描服务暂时不可用，请稍后重试");
        } catch (Exception e) {
            if (e instanceof BusinessException businessException) {
                throw businessException;
            }
            throw new BusinessException(ErrorCode.EXTERNAL_SERVICE_ERROR, "周边扫描失败，请稍后重试");
        }
    }

    private PlaceResult parse(JsonNode poi) {
        String id = text(poi.path("id"));
        String name = text(poi.path("name"));
        if (!StringUtils.hasText(name)) {
            return null;
        }
        String location = text(poi.path("location"));
        String[] parts = location.split(",");
        BigDecimal longitude = null;
        BigDecimal latitude = null;
        if (parts.length == 2) {
            try {
                longitude = new BigDecimal(parts[0]);
                latitude = new BigDecimal(parts[1]);
            } catch (NumberFormatException ignored) {
                longitude = null;
                latitude = null;
            }
        }
        if (longitude == null || latitude == null) {
            return null;
        }
        String coverUrl = firstPhoto(poi.path("photos"));
        return new PlaceResult(
                id,
                name,
                text(poi.path("address")),
                text(poi.path("cityname")),
                longitude,
                latitude,
                coverUrl,
                parseDistance(poi.path("distance"))
        );
    }

    private String firstPhoto(JsonNode photos) {
        if (photos == null || !photos.isArray() || photos.isEmpty()) {
            return null;
        }
        for (JsonNode photo : photos) {
            String url = text(photo.path("url"));
            if (StringUtils.hasText(url)) {
                return url.startsWith("http://") ? "https://" + url.substring(7) : url;
            }
        }
        return null;
    }

    private Integer parseDistance(JsonNode node) {
        String value = text(node);
        if (!StringUtils.hasText(value)) {
            return null;
        }
        try {
            return Integer.valueOf(value);
        } catch (NumberFormatException e) {
            return null;
        }
    }

    private String text(JsonNode node) {
        if (node == null || node.isMissingNode() || node.isNull() || node.isArray()) {
            return "";
        }
        return node.asText("");
    }

    /**
     * 高德餐饮 POI 精简结果。
     */
    public record PlaceResult(
            String poiId,
            String name,
            String address,
            String city,
            BigDecimal longitude,
            BigDecimal latitude,
            String coverUrl,
            Integer distanceMeters
    ) {
    }
}