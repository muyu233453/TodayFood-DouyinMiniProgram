package com.todayeat.infra.storage;

import com.todayeat.common.error.BusinessException;
import com.todayeat.common.error.ErrorCode;
import com.todayeat.config.MinioProperties;
import com.todayeat.infra.storage.dto.UploadResult;
import io.minio.GetObjectArgs;
import io.minio.MinioClient;
import io.minio.PutObjectArgs;
import io.minio.StatObjectArgs;
import io.minio.StatObjectResponse;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.util.StringUtils;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.servlet.support.ServletUriComponentsBuilder;

import java.io.InputStream;
import java.time.LocalDate;
import java.time.format.DateTimeFormatter;
import java.util.Map;
import java.util.Set;
import java.util.UUID;

/**
 * 文件存储：服务端中转上传至 MinIO，返回可直接访问的地址。
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class MinioStorageService {

    private static final Set<String> IMAGE_SCENES = Set.of("shop_cover", "dish_cover", "tutorial_cover");
    private static final Set<String> VIDEO_SCENES = Set.of("tutorial_video");

    private static final Map<String, String> CONTENT_TYPE_TO_EXT = Map.of(
            "image/jpeg", "jpg",
            "image/png", "png",
            "image/webp", "webp",
            "video/mp4", "mp4",
            "video/webm", "webm"
    );
    private static final Map<String, String> EXT_TO_CONTENT_TYPE = Map.of(
            "jpg", "image/jpeg",
            "png", "image/png",
            "webp", "image/webp",
            "mp4", "video/mp4",
            "webm", "video/webm"
    );
    private static final Set<String> IMAGE_EXTS = Set.of("jpg", "png", "webp");
    private static final Set<String> VIDEO_EXTS = Set.of("mp4", "webm");

    private static final long MAX_IMAGE_SIZE = 10L * 1024 * 1024;
    private static final long MAX_VIDEO_SIZE = 2048L * 1024 * 1024;

    private final MinioClient minioClient;
    private final MinioProperties properties;

    public UploadResult upload(MultipartFile file, String scene) {
        if (file == null || file.isEmpty()) {
            throw new BusinessException(ErrorCode.BAD_REQUEST, "请选择要上传的文件");
        }
        boolean video = VIDEO_SCENES.contains(scene);
        if (!video && !IMAGE_SCENES.contains(scene)) {
            throw new BusinessException(ErrorCode.BAD_REQUEST, "上传场景不合法");
        }
        if (video) {
            if (file.getSize() > MAX_VIDEO_SIZE) {
                throw new BusinessException(ErrorCode.BAD_REQUEST, "视频不能超过 2GB");
            }
        } else {
            if (file.getSize() > MAX_IMAGE_SIZE) {
                throw new BusinessException(ErrorCode.BAD_REQUEST, "图片不能超过 10MB");
            }
        }

        // 扩展名优先按 content-type 推断；小程序 uploadFile 常上报 octet-stream，且模拟器 tempFilePath 扩展名不可靠，故信任 scene 兜底
        String contentType = file.getContentType();
        String originalFilename = file.getOriginalFilename();
        log.info("上传文件：scene={}, contentType={}, filename={}, size={}", scene, contentType, originalFilename, file.getSize());
        String ext = contentType == null ? null : CONTENT_TYPE_TO_EXT.get(contentType);
        if (ext == null) {
            ext = extFromFilename(originalFilename);
        }
        if (video) {
            if (ext == null || !VIDEO_EXTS.contains(ext)) {
                ext = "mp4";
            }
        } else {
            if (ext == null || !IMAGE_EXTS.contains(ext)) {
                ext = "jpg";
            }
        }

        String finalContentType = EXT_TO_CONTENT_TYPE.get(ext);
        String objectKey = scene + "/"
                + LocalDate.now().format(DateTimeFormatter.BASIC_ISO_DATE) + "/"
                + UUID.randomUUID().toString().replace("-", "")
                + "." + ext;
        try (InputStream input = file.getInputStream()) {
            minioClient.putObject(PutObjectArgs.builder()
                    .bucket(properties.getBucket())
                    .object(objectKey)
                    .stream(input, file.getSize(), -1)
                    .contentType(finalContentType)
                    .build());
        } catch (Exception e) {
            log.error("文件上传到 MinIO 失败：{}", e.getMessage());
            throw new BusinessException(ErrorCode.EXTERNAL_SERVICE_ERROR, "文件上传失败，请稍后重试");
        }
        return new UploadResult(publicUrl(objectKey), objectKey);
    }

    private String extFromFilename(String filename) {
        if (filename == null) {
            return null;
        }
        int dot = filename.lastIndexOf('.');
        if (dot < 0 || dot == filename.length() - 1) {
            return null;
        }
        String ext = filename.substring(dot + 1).toLowerCase();
        return EXT_TO_CONTENT_TYPE.containsKey(ext) ? ext : null;
    }

    public String publicUrl(String objectKey) {
        String base = StringUtils.hasText(properties.getPublicBaseUrl())
                ? properties.getPublicBaseUrl().trim()
                : currentRequestBase();
        if (StringUtils.hasText(base)) {
            return stripTrailingSlash(base) + "/api/app/files/" + objectKey;
        }
        // 无请求上下文时退回 MinIO 直连地址
        return stripTrailingSlash(properties.getEndpoint()) + "/" + properties.getBucket() + "/" + objectKey;
    }

    /**
     * 读取对象用于代理下载，支持单段 Range 请求以便视频拖动播放。
     */
    public StoredObject openObject(String rawKey, String rangeHeader) {
        String key = normalizeKey(rawKey);
        try {
            StatObjectResponse stat = minioClient.statObject(StatObjectArgs.builder()
                    .bucket(properties.getBucket())
                    .object(key)
                    .build());
            long size = stat.size();
            String contentType = StringUtils.hasText(stat.contentType())
                    ? stat.contentType()
                    : guessContentType(key);
            long start = 0;
            long end = size - 1;
            boolean partial = false;
            if (StringUtils.hasText(rangeHeader) && rangeHeader.startsWith("bytes=")) {
                String spec = rangeHeader.substring("bytes=".length()).split(",")[0].trim();
                String[] parts = spec.split("-", -1);
                if (parts.length == 2) {
                    try {
                        if (!parts[0].isEmpty()) {
                            start = Long.parseLong(parts[0]);
                        }
                        if (!parts[1].isEmpty()) {
                            end = Long.parseLong(parts[1]);
                        }
                        end = Math.min(end, size - 1);
                        partial = end >= start;
                    } catch (NumberFormatException ignored) {
                        start = 0;
                        end = size - 1;
                        partial = false;
                    }
                }
            }
            long length = end - start + 1;
            InputStream stream = minioClient.getObject(GetObjectArgs.builder()
                    .bucket(properties.getBucket())
                    .object(key)
                    .offset(start)
                    .length(length)
                    .build());
            String contentRange = partial ? "bytes " + start + "-" + end + "/" + size : null;
            return new StoredObject(stream, length, contentType, partial, contentRange);
        } catch (Exception e) {
            log.warn("读取对象失败：key={}, {}", key, e.getMessage());
            throw new BusinessException(ErrorCode.NOT_FOUND, "文件不存在或已删除");
        }
    }

    private String normalizeKey(String rawKey) {
        String key = rawKey == null ? "" : rawKey.trim();
        while (key.startsWith("/")) {
            key = key.substring(1);
        }
        if (!StringUtils.hasText(key) || key.contains("..")) {
            throw new BusinessException(ErrorCode.NOT_FOUND, "文件不存在或已删除");
        }
        return key;
    }

    private String guessContentType(String key) {
        String ext = extFromFilename(key);
        return ext == null ? "application/octet-stream" : EXT_TO_CONTENT_TYPE.get(ext);
    }

    private String currentRequestBase() {
        try {
            return ServletUriComponentsBuilder.fromCurrentContextPath().build().toUriString();
        } catch (Exception e) {
            return null;
        }
    }

    private String stripTrailingSlash(String value) {
        return value.endsWith("/") ? value.substring(0, value.length() - 1) : value;
    }

    /**
     * 代理下载对象：数据流、长度、类型与 Range 信息。
     */
    public record StoredObject(InputStream stream, long length, String contentType,
                               boolean partial, String contentRange) {
    }
}