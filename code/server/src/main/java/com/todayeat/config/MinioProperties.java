package com.todayeat.config;

import lombok.Getter;
import lombok.Setter;
import org.springframework.boot.context.properties.ConfigurationProperties;

/**
 * MinIO 对象存储配置。
 */
@Getter
@Setter
@ConfigurationProperties(prefix = "app.minio")
public class MinioProperties {

    /** 服务地址，例如 http://127.0.0.1:9002 */
    private String endpoint;

    /**
     * 媒体文件对外访问地址前缀（如 http://192.168.1.10:8080）。
     * 留空时自动取上传请求的域名，保证手机端拿到可访问的地址。
     */
    private String publicBaseUrl;

    /** 访问账号 */
    private String accessKey;

    /** 访问密钥 */
    private String secretKey;

    /** 默认桶名称 */
    private String bucket;
}