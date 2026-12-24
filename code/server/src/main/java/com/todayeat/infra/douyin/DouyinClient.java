package com.todayeat.infra.douyin;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.todayeat.common.error.BusinessException;
import com.todayeat.common.error.ErrorCode;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpEntity;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.stereotype.Component;
import org.springframework.util.StringUtils;
import org.springframework.web.client.RestClientException;
import org.springframework.web.client.RestTemplate;

import java.util.LinkedHashMap;
import java.util.Map;

/**
 * 抖音开放平台适配：小程序登录 code2session。
 */
@Component
public class DouyinClient {

    private static final String CODE2SESSION_URL = "https://developer.toutiao.com/api/apps/v2/jscode2session";

    private final RestTemplate restTemplate;
    private final ObjectMapper objectMapper;
    private final String appId;
    private final String secret;

    public DouyinClient(@Value("${app.douyin.appid:}") String appId,
                        @Value("${app.douyin.secret:}") String secret,
                        ObjectMapper objectMapper) {
        this.appId = appId;
        this.secret = secret;
        this.objectMapper = objectMapper;
        org.springframework.http.client.SimpleClientHttpRequestFactory factory =
                new org.springframework.http.client.SimpleClientHttpRequestFactory();
        factory.setConnectTimeout(3000);
        factory.setReadTimeout(5000);
        this.restTemplate = new RestTemplate(factory);
    }

    /** 是否已配置抖音 AppID 与 AppSecret */
    public boolean isConfigured() {
        return StringUtils.hasText(appId) && StringUtils.hasText(secret);
    }

    /**
     * 用登录 code 换取用户 openid / unionid / session_key。
     */
    public DouyinSession code2session(String code) {
        if (!isConfigured()) {
            throw new BusinessException(ErrorCode.EXTERNAL_SERVICE_ERROR, "抖音登录未配置，请联系管理员");
        }
        HttpHeaders headers = new HttpHeaders();
        headers.setContentType(MediaType.APPLICATION_JSON);
        Map<String, String> body = new LinkedHashMap<>();
        body.put("appid", appId);
        body.put("secret", secret);
        body.put("code", code);
        HttpEntity<Map<String, String>> entity = new HttpEntity<>(body, headers);
        try {
            ResponseEntity<String> response = restTemplate.postForEntity(CODE2SESSION_URL, entity, String.class);
            JsonNode root = objectMapper.readTree(response.getBody());
            if (root.path("err_no").asInt(-1) != 0) {
                String tips = root.path("err_tips").asText("登录失败");
                throw new BusinessException(ErrorCode.UNAUTHORIZED, "抖音登录失败：" + tips);
            }
            JsonNode data = root.path("data");
            String openid = data.path("openid").asText("");
            if (!StringUtils.hasText(openid)) {
                throw new BusinessException(ErrorCode.UNAUTHORIZED, "抖音登录失败：未获取到 openid");
            }
            return new DouyinSession(
                    openid,
                    data.path("unionid").asText(""),
                    data.path("session_key").asText("")
            );
        } catch (RestClientException e) {
            throw new BusinessException(ErrorCode.EXTERNAL_SERVICE_ERROR, "抖音登录服务不可用，请稍后重试");
        } catch (BusinessException e) {
            throw e;
        } catch (Exception e) {
            throw new BusinessException(ErrorCode.EXTERNAL_SERVICE_ERROR, "抖音登录失败，请稍后重试");
        }
    }

    /**
     * code2session 返回结果。
     */
    public record DouyinSession(String openid, String unionid, String sessionKey) {
    }
}