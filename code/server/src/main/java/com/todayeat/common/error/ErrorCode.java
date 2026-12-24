package com.todayeat.common.error;

import lombok.Getter;

/**
 * 统一业务错误码。
 * <p>约定：0 成功；4xxxx 客户端类错误；5xxxx 服务端类错误。</p>
 */
@Getter
public enum ErrorCode {

    SUCCESS(0, "成功"),

    BAD_REQUEST(40000, "请求参数有误"),
    UNAUTHORIZED(40100, "登录状态已失效，请重新登录"),
    FORBIDDEN(40300, "没有操作权限"),
    NOT_FOUND(40400, "资源不存在"),
    METHOD_NOT_ALLOWED(40500, "请求方法不支持"),
    CONFLICT(40900, "数据状态冲突"),
    TOO_MANY_REQUESTS(42900, "操作过于频繁，请稍后再试"),

    ACCOUNT_BANNED(40001, "账号已被封禁"),
    CONTENT_RISKY(40002, "内容未通过安全校验"),

    EXTERNAL_SERVICE_ERROR(50200, "外部服务调用失败"),
    INTERNAL_ERROR(50000, "服务内部错误");

    private final int code;
    private final String message;

    ErrorCode(int code, String message) {
        this.code = code;
        this.message = message;
    }
}