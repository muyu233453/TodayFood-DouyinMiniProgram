package com.todayeat.infra.agent;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.ResponseEntity;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.stereotype.Component;
import org.springframework.util.StringUtils;
import org.springframework.web.client.RestTemplate;

import java.util.List;
import java.util.Optional;

/**
 * 智能筛选 Agent 客户端：调用独立部署的 FoodPicker Agent（Node 服务）完成抽取前 AI 筛选。
 * 调用失败返回 empty，由调用方降级为随机抽取，保证抽取主链路可用。
 */
@Component
public class FoodPickerAgentClient {

    private static final Logger log = LoggerFactory.getLogger(FoodPickerAgentClient.class);

    private final RestTemplate restTemplate;
    private final String agentUrl;

    public FoodPickerAgentClient(@Value("${app.agent.url:http://127.0.0.1:8090}") String agentUrl) {
        this.agentUrl = agentUrl;
        SimpleClientHttpRequestFactory factory = new SimpleClientHttpRequestFactory();
        factory.setConnectTimeout(2000);
        factory.setReadTimeout(8000);
        this.restTemplate = new RestTemplate(factory);
    }

    public boolean isConfigured() {
        return StringUtils.hasText(agentUrl);
    }

    /** 调用 Agent 完成筛选；失败返回 empty，不抛异常。 */
    public Optional<AgentPickResult> pick(AgentPickRequest request) {
        if (!isConfigured()) {
            return Optional.empty();
        }
        try {
            ResponseEntity<AgentPickResult> resp = restTemplate.postForEntity(
                    agentUrl + "/pick", request, AgentPickResult.class);
            if (resp.getStatusCode().is2xxSuccessful() && resp.getBody() != null) {
                return Optional.of(resp.getBody());
            }
            return Optional.empty();
        } catch (Exception e) {
            log.warn("调用智能筛选 Agent 失败，降级为随机抽取：{}", e.getMessage());
            return Optional.empty();
        }
    }

    // —— 与 Agent 服务对齐的契约 DTO（仅保留后端能提供的字段，避免空值序列化） ——

    public record AgentPickRequest(String mode, int limit, AgentUser user, List<AgentPoolItem> pool) {
    }

    public record AgentUser(List<String> statusTags, String freeText, List<String> allergies, List<String> dislikes) {
    }

    public record AgentPoolItem(String id, String kind, String name, List<String> tags) {
    }

    public record AgentPickResult(boolean ok, List<AgentCandidate> candidates, List<AgentExcluded> excluded,
                                  String explanation) {
    }

    public record AgentCandidate(String id, String kind, String name, double score, List<String> matchReasons) {
    }

    public record AgentExcluded(String id, String name, String excludedBy, String reason) {
    }
}
