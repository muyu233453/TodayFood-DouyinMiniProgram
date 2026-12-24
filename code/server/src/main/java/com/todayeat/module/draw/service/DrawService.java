package com.todayeat.module.draw.service;

import com.todayeat.common.security.SecurityUtils;
import com.todayeat.infra.agent.FoodPickerAgentClient;
import com.todayeat.infra.agent.FoodPickerAgentClient.AgentPickRequest;
import com.todayeat.infra.agent.FoodPickerAgentClient.AgentPickResult;
import com.todayeat.infra.agent.FoodPickerAgentClient.AgentPoolItem;
import com.todayeat.infra.agent.FoodPickerAgentClient.AgentUser;
import com.todayeat.module.customshop.entity.CustomShop;
import com.todayeat.module.customshop.service.CustomShopService;
import com.todayeat.module.draw.dto.CookDrawResult;
import com.todayeat.module.draw.dto.DrawShopResult;
import com.todayeat.module.draw.dto.DrawShopVO;
import com.todayeat.module.nearby.dto.NearbyShopVO;
import com.todayeat.module.nearby.service.NearbyService;
import com.todayeat.module.tutorial.dto.TutorialVO;
import com.todayeat.module.tutorial.service.TutorialService;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.util.StringUtils;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Optional;
import java.util.concurrent.ThreadLocalRandom;
import java.util.stream.Collectors;

/**
 * 抽取决策（U1）：点餐模式从附近上架店铺 + 当前用户自定义店铺中随机抽取一家。
 * 当用户提供自然语言需求（condition）时，先交由智能筛选 Agent 缩小候选池，再随机抽取。
 */
@Service
@RequiredArgsConstructor
public class DrawService {

    private static final int AGENT_LIMIT = 10;

    private final NearbyService nearbyService;
    private final CustomShopService customShopService;
    private final TutorialService tutorialService;
    private final FoodPickerAgentClient agentClient;

    public DrawShopResult drawShop(BigDecimal longitude, BigDecimal latitude, Integer radiusKm, String condition) {
        List<DrawShopVO> candidates = new ArrayList<>();
        for (NearbyShopVO shop : nearbyService.nearby(longitude, latitude, radiusKm)) {
            candidates.add(DrawShopVO.fromNearby(shop));
        }
        // 已登录用户的自定义店铺无条件参与抽取
        Long userId = SecurityUtils.currentUserIdOrNull();
        if (userId != null) {
            for (CustomShop shop : customShopService.listActive(userId)) {
                candidates.add(DrawShopVO.fromCustom(shop));
            }
        }
        if (candidates.isEmpty()) {
            return new DrawShopResult(null, 0, "NO_SHOPS", null);
        }

        List<DrawShopVO> pool = candidates;
        String explanation = null;
        if (StringUtils.hasText(condition)) {
            List<AgentPoolItem> items = new ArrayList<>(candidates.size());
            for (int i = 0; i < candidates.size(); i++) {
                items.add(new AgentPoolItem(String.valueOf(i), "shop_item", candidates.get(i).name(), List.of()));
            }
            Optional<AgentPickResult> result = agentClient.pick(new AgentPickRequest(
                    "order", Math.min(candidates.size(), AGENT_LIMIT),
                    new AgentUser(List.of(), condition.trim(), List.of(), List.of()), items));
            List<DrawShopVO> filtered = applyShopFilter(candidates, result);
            if (!filtered.isEmpty()) {
                pool = filtered;
                explanation = result.map(AgentPickResult::explanation).orElse(null);
            }
        }

        DrawShopVO shop = pool.get(ThreadLocalRandom.current().nextInt(pool.size()));
        return new DrawShopResult(shop, candidates.size(), null, explanation);
    }

    /** 做饭抽取：从有可观看教程的 ACTIVE 制作菜品中随机抽一道，并列出该菜品全部教程 */
    public CookDrawResult drawCook(String condition) {
        List<TutorialVO> candidates = tutorialService.listCookCandidates();
        if (candidates.isEmpty()) {
            return new CookDrawResult(null, null, List.of(), 0, "NO_CANDIDATE", null);
        }
        Map<Long, List<TutorialVO>> byDish = candidates.stream()
                .filter(tutorial -> tutorial.cookingDishId() != null)
                .collect(Collectors.groupingBy(TutorialVO::cookingDishId));
        List<Long> dishIds = new ArrayList<>(byDish.keySet());

        List<Long> pool = dishIds;
        String explanation = null;
        if (StringUtils.hasText(condition)) {
            Map<Long, List<String>> dishTags = tutorialService.listDishTags(dishIds);
            List<AgentPoolItem> items = new ArrayList<>(dishIds.size());
            for (int i = 0; i < dishIds.size(); i++) {
                Long dishIdOfItem = dishIds.get(i);
                String name = byDish.get(dishIdOfItem).get(0).dishName();
                items.add(new AgentPoolItem(String.valueOf(i), "recipe", name,
                        dishTags.getOrDefault(dishIdOfItem, List.of())));
            }
            Optional<AgentPickResult> result = agentClient.pick(new AgentPickRequest(
                    "cook", Math.min(dishIds.size(), AGENT_LIMIT),
                    new AgentUser(List.of(), condition.trim(), List.of(), List.of()), items));
            List<Long> filtered = applyCookFilter(dishIds, result);
            if (!filtered.isEmpty()) {
                pool = filtered;
                explanation = result.map(AgentPickResult::explanation).orElse(null);
            }
        }

        Long dishId = pool.get(ThreadLocalRandom.current().nextInt(pool.size()));
        List<TutorialVO> tutorials = byDish.get(dishId).stream()
                .sorted(Comparator.comparing(TutorialVO::publishedAt,
                        Comparator.nullsLast(Comparator.reverseOrder())))
                .toList();
        return new CookDrawResult(dishId, tutorials.get(0).dishName(), tutorials, tutorials.size(), null, explanation);
    }

    private List<DrawShopVO> applyShopFilter(List<DrawShopVO> candidates, Optional<AgentPickResult> result) {
        if (result.isEmpty() || !result.get().ok() || result.get().candidates() == null
                || result.get().candidates().isEmpty()) {
            return List.of();
        }
        return result.get().candidates().stream()
                .map(candidate -> parseIndex(candidate.id()))
                .filter(index -> index >= 0 && index < candidates.size())
                .map(candidates::get)
                .toList();
    }

    private List<Long> applyCookFilter(List<Long> dishIds, Optional<AgentPickResult> result) {
        if (result.isEmpty() || !result.get().ok() || result.get().candidates() == null
                || result.get().candidates().isEmpty()) {
            return List.of();
        }
        return result.get().candidates().stream()
                .map(candidate -> parseIndex(candidate.id()))
                .filter(index -> index >= 0 && index < dishIds.size())
                .map(dishIds::get)
                .filter(Objects::nonNull)
                .toList();
    }

    private int parseIndex(String id) {
        try {
            return Integer.parseInt(id);
        } catch (Exception e) {
            return -1;
        }
    }
}
