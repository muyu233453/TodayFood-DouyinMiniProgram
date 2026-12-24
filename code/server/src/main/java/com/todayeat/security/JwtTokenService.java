package com.todayeat.security;

import com.todayeat.config.JwtProperties;
import io.jsonwebtoken.Claims;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.security.Keys;
import org.springframework.stereotype.Service;

import javax.crypto.SecretKey;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.time.Instant;
import java.util.Date;

/**
 * JWT 签发与解析。用户端与后台端使用同一密钥、不同声明类型与有效期。
 */
@Service
public class JwtTokenService {

    private static final String CLAIM_TYPE = "type";

    private final JwtProperties properties;
    private final SecretKey secretKey;

    public JwtTokenService(JwtProperties properties) {
        this.properties = properties;
        this.secretKey = Keys.hmacShaKeyFor(properties.getSecret().getBytes(StandardCharsets.UTF_8));
    }

    public String issueUserToken(Long userId) {
        return issue(userId, LoginUser.TYPE_USER, properties.getUserTtl());
    }

    public String issueAdminToken(Long adminId) {
        return issue(adminId, LoginUser.TYPE_ADMIN, properties.getAdminTtl());
    }

    private String issue(Long id, String type, Duration ttl) {
        Instant now = Instant.now();
        return Jwts.builder()
                .subject(String.valueOf(id))
                .claim(CLAIM_TYPE, type)
                .issuedAt(Date.from(now))
                .expiration(Date.from(now.plus(ttl)))
                .signWith(secretKey)
                .compact();
    }

    /**
     * 解析令牌，签名或有效期不合法时抛出 {@link io.jsonwebtoken.JwtException}。
     */
    public LoginUser parse(String token) {
        Claims claims = Jwts.parser()
                .verifyWith(secretKey)
                .build()
                .parseSignedClaims(token)
                .getPayload();
        return new LoginUser(Long.valueOf(claims.getSubject()), claims.get(CLAIM_TYPE, String.class));
    }
}