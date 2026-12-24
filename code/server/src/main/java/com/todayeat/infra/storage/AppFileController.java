package com.todayeat.infra.storage;

import com.todayeat.common.api.ApiResponse;
import com.todayeat.common.error.BusinessException;
import com.todayeat.common.error.ErrorCode;
import com.todayeat.infra.storage.dto.UploadResult;
import lombok.RequiredArgsConstructor;
import org.springframework.core.io.InputStreamResource;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RequestPart;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

import java.util.Set;

/**
 * 用户端文件上传与媒体读取接口（教程视频 / 封面）。
 */
@RestController
@RequestMapping("/api/app/files")
@RequiredArgsConstructor
public class AppFileController {

    private static final Set<String> ALLOWED_SCENES = Set.of("tutorial_video", "tutorial_cover");

    private final MinioStorageService storageService;

    @PostMapping(value = "/upload", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @PreAuthorize("hasRole('USER')")
    public ApiResponse<UploadResult> upload(@RequestPart("file") MultipartFile file,
                                            @RequestParam String scene) {
        if (!ALLOWED_SCENES.contains(scene)) {
            throw new BusinessException(ErrorCode.BAD_REQUEST, "上传场景不合法");
        }
        return ApiResponse.ok(storageService.upload(file, scene));
    }

    /**
     * 媒体代理读取：手机端无法直连 MinIO，统一经由后端转发，并支持 Range 播放。
     */
    @GetMapping("/{*key}")
    public ResponseEntity<InputStreamResource> read(@PathVariable("key") String key,
                                                    @RequestHeader(value = HttpHeaders.RANGE, required = false) String range) {
        MinioStorageService.StoredObject object = storageService.openObject(key, range);
        ResponseEntity.BodyBuilder builder = ResponseEntity
                .status(object.partial() ? HttpStatus.PARTIAL_CONTENT : HttpStatus.OK)
                .contentType(MediaType.parseMediaType(object.contentType()))
                .header(HttpHeaders.ACCEPT_RANGES, "bytes")
                .contentLength(object.length());
        if (object.partial()) {
            builder.header(HttpHeaders.CONTENT_RANGE, object.contentRange());
        }
        return builder.body(new InputStreamResource(object.stream()));
    }
}