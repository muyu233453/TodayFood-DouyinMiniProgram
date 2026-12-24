package com.todayeat.config;

import lombok.Getter;
import lombok.Setter;
import org.springframework.boot.context.properties.ConfigurationProperties;

import java.time.Duration;

/**
 * JWT 配置：用户端与后台端使用不同有效期。
 */
@Getter
@Setter
@ConfigurationProperties(prefix = "app.jwt")
public class JwtProperties {

    /** 签名密钥，长度不少于 32 字节 */
    private String secret;

    /** 小程序用户令牌有效期 */
    private Duration userTtl = Duration.ofDays(7);

    /** 管理后台令牌有效期 */
    private Duration adminTtl = Duration.ofHours(2);
}