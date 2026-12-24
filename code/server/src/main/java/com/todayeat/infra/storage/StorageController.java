package com.todayeat.infra.storage;

import com.todayeat.common.api.ApiResponse;
import com.todayeat.infra.storage.dto.UploadResult;
import lombok.RequiredArgsConstructor;
import org.springframework.http.MediaType;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RequestPart;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

/**
 * 后台图片上传接口。
 */
@RestController
@RequestMapping("/api/admin/files")
@RequiredArgsConstructor
public class StorageController {

    private final MinioStorageService storageService;

    @PostMapping(value = "/upload", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ApiResponse<UploadResult> upload(@RequestPart("file") MultipartFile file,
                                            @RequestParam(defaultValue = "shop_cover") String scene) {
        return ApiResponse.ok(storageService.upload(file, scene));
    }
}