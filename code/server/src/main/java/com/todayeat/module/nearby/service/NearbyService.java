package com.todayeat.module.nearby.service;

import com.baomidou.mybatisplus.core.toolkit.Wrappers;
import com.todayeat.common.error.BusinessException;
import com.todayeat.common.error.ErrorCode;
import com.todayeat.infra.map.AmapPlaceClient;
import com.todayeat.module.basedata.entity.Region;
import com.todayeat.module.basedata.entity.ShopCategory;
import com.todayeat.module.basedata.repository.RegionMapper;
import com.todayeat.module.basedata.repository.ShopCategoryMapper;
import com.todayeat.module.nearby.dto.NearbyShopVO;
import com.todayeat.module.nearby.dto.ScanResult;
import com.todayeat.module.store.entity.Shop;
import com.todayeat.module.store.repository.ShopMapper;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.dao.DuplicateKeyException;
import org.springframework.stereotype.Service;
import org.springframework.util.StringUtils;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;

/**
 * 附近店铺（U1 支撑）：定位后扫描周边餐饮 POI 写入汇总池，并按距离查询。
 */
@Service
@RequiredArgsConstructor
public class NearbyService {

    /** 单次扫描最多入库的店铺数 */
    private static final int MAX_SCAN = 100;
    private static final int STATUS_ON = 1;
    private static final int REVIEW_PENDING = 0;
    private static final double EARTH_RADIUS_METERS = 6371000.0;

    private final AmapPlaceClient amapPlaceClient;
    private final ShopMapper shopMapper;
    private final ShopCategoryMapper shopCategoryMapper;
    private final RegionMapper regionMapper;

    @Value("${app.draw-radius-km:3}")
    private int defaultRadiusKm;

    /**
     * 扫描并入库：已存在（按 POI 去重）则复用，不存在则新建为上架、未处理状态。
     */
    public ScanResult scan(BigDecimal longitude, BigDecimal latitude, Integer radiusKm) {
        validateCoordinate(longitude, latitude);
        int radiusMeters = resolveRadiusMeters(radiusKm);
        List<AmapPlaceClient.PlaceResult> places = amapPlaceClient.around(longitude, latitude, radiusMeters, MAX_SCAN);

        List<String> poiIds = places.stream()
                .map(AmapPlaceClient.PlaceResult::poiId)
                .filter(StringUtils::hasText)
                .distinct()
                .toList();
        Map<String, Shop> existingByPoi = poiIds.isEmpty() ? Map.of()
                : shopMapper.selectList(Wrappers.<Shop>lambdaQuery().in(Shop::getPoiId, poiIds))
                .stream()
                .collect(java.util.stream.Collectors.toMap(Shop::getPoiId, shop -> shop, (a, b) -> a));

        int inserted = 0;
        List<NearbyShopVO> shops = new ArrayList<>();
        Set<String> seenWithoutPoi = new HashSet<>();
        for (AmapPlaceClient.PlaceResult place : places) {
            Shop shop = existingByPoi.get(place.poiId());
            if (shop == null) {
                if (!StringUtils.hasText(place.poiId())) {
                    // 无 POI 标识的店按名称内存去重，避免同一次扫描重复入库
                    if (!seenWithoutPoi.add(place.name())) {
                        continue;
                    }
                }
                shop = insert(place);
                inserted++;
            }
            int distance = place.distanceMeters() != null
                    ? place.distanceMeters()
                    : distanceMeters(longitude, latitude, shop.getLongitude(), shop.getLatitude());
            shops.add(NearbyShopVO.from(shop, distance));
        }
        shops.sort(Comparator.comparing(NearbyShopVO::distanceMeters));
        return new ScanResult(inserted, shops);
    }

    /**
     * 读取汇总池中附近上架店铺，按距离升序，不触发外部扫描。
     */
    public List<NearbyShopVO> nearby(BigDecimal longitude, BigDecimal latitude, Integer radiusKm) {
        validateCoordinate(longitude, latitude);
        int radiusMeters = resolveRadiusMeters(radiusKm);
        List<Shop> shops = shopMapper.selectList(Wrappers.<Shop>lambdaQuery()
                .eq(Shop::getStatus, STATUS_ON)
                .isNull(Shop::getDeletedAt));

        List<NearbyShopVO> result = new ArrayList<>();
        for (Shop shop : shops) {
            if (shop.getLongitude() == null || shop.getLatitude() == null) {
                continue;
            }
            int distance = distanceMeters(longitude, latitude, shop.getLongitude(), shop.getLatitude());
            if (distance <= radiusMeters) {
                result.add(NearbyShopVO.from(shop, distance));
            }
        }
        result.sort(Comparator.comparing(NearbyShopVO::distanceMeters));
        return result;
    }

    private Shop insert(AmapPlaceClient.PlaceResult place) {
        Shop shop = new Shop();
        shop.setName(place.name());
        shop.setCoverUrl(StringUtils.hasText(place.coverUrl()) ? place.coverUrl() : "");
        shop.setAddress(StringUtils.hasText(place.address()) ? place.address() : place.name());
        shop.setCity(place.city());
        shop.setPoiId(place.poiId());
        shop.setLongitude(place.longitude());
        shop.setLatitude(place.latitude());
        shop.setGrouponShopUrl(null);
        shop.setStatus(STATUS_ON);
        shop.setReviewStatus(REVIEW_PENDING);
        shop.setCategoryId(defaultCategoryId());
        shop.setRegionId(defaultRegionId());
        try {
            shopMapper.insert(shop);
            return shop;
        } catch (DuplicateKeyException e) {
            // 并发扫描同一新店：唯一索引冲突后复用已入库记录
            Shop existing = shopMapper.selectOne(Wrappers.<Shop>lambdaQuery()
                    .eq(Shop::getPoiId, place.poiId())
                    .last("LIMIT 1"));
            return existing == null ? shop : existing;
        }
    }

    private Long defaultCategoryId() {
        ShopCategory category = shopCategoryMapper.selectOne(Wrappers.<ShopCategory>lambdaQuery()
                .eq(ShopCategory::getStatus, 1)
                .orderByAsc(ShopCategory::getId)
                .last("LIMIT 1"));
        if (category == null) {
            throw new BusinessException(ErrorCode.INTERNAL_ERROR, "尚未配置店铺分类，请先添加基础数据");
        }
        return category.getId();
    }

    private Long defaultRegionId() {
        Region region = regionMapper.selectOne(Wrappers.<Region>lambdaQuery()
                .eq(Region::getStatus, 1)
                .orderByAsc(Region::getId)
                .last("LIMIT 1"));
        if (region == null) {
            throw new BusinessException(ErrorCode.INTERNAL_ERROR, "尚未配置区域，请先添加基础数据");
        }
        return region.getId();
    }

    private void validateCoordinate(BigDecimal longitude, BigDecimal latitude) {
        if (longitude == null || latitude == null) {
            throw new BusinessException(ErrorCode.BAD_REQUEST, "缺少定位坐标");
        }
        if (longitude.abs().compareTo(BigDecimal.valueOf(180)) > 0
                || latitude.abs().compareTo(BigDecimal.valueOf(90)) > 0) {
            throw new BusinessException(ErrorCode.BAD_REQUEST, "定位坐标不合法");
        }
    }

    private int resolveRadiusMeters(Integer radiusKm) {
        int km = radiusKm == null ? defaultRadiusKm : radiusKm;
        return Math.max(1, Math.min(km, 50)) * 1000;
    }

    private int distanceMeters(BigDecimal lng1, BigDecimal lat1, BigDecimal lng2, BigDecimal lat2) {
        double lat1r = Math.toRadians(lat1.doubleValue());
        double lat2r = Math.toRadians(lat2.doubleValue());
        double dLat = Math.toRadians(lat2.doubleValue() - lat1.doubleValue());
        double dLng = Math.toRadians(lng2.doubleValue() - lng1.doubleValue());
        double a = Math.sin(dLat / 2) * Math.sin(dLat / 2)
                + Math.cos(lat1r) * Math.cos(lat2r) * Math.sin(dLng / 2) * Math.sin(dLng / 2);
        double c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
        return (int) Math.round(EARTH_RADIUS_METERS * c);
    }
}