package com.todayeat.infra.storage.dto;

/**
 * 图片上传结果。
 */
public record UploadResult(String url, String objectKey) {
}