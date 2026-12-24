package com.todayeat.module.account.service;

import com.baomidou.mybatisplus.core.toolkit.Wrappers;
import com.baomidou.mybatisplus.core.conditions.update.UpdateWrapper;
import com.todayeat.common.error.BusinessException;
import com.todayeat.common.error.ErrorCode;
import com.todayeat.infra.douyin.DouyinClient;
import com.todayeat.module.account.dto.AppLoginRequest;
import com.todayeat.module.account.dto.AppLoginResponse;
import com.todayeat.module.account.entity.AppUser;
import com.todayeat.module.account.repository.AppUserMapper;
import com.todayeat.security.JwtTokenService;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.util.StringUtils;

import java.time.LocalDateTime;

/**
 * 用户端登录：优先走抖音 code2session 真实登录（首次自动注册），未配置时降级开发登录。
 */
@Service
@RequiredArgsConstructor
public class AppAuthService {

    private static final String DEV_OPEN_ID = "dev_today_food";
    private static final int STATUS_NORMAL = 1;

    private final AppUserMapper appUserMapper;
    private final JwtTokenService jwtTokenService;
    private final DouyinClient douyinClient;

    public AppLoginResponse login(AppLoginRequest request) {
        String code = request == null ? null : request.code();
        String openId = request == null ? null : request.openId();
        String profileNickname = normalizeNickname(request == null ? null : request.nickname());
        String profileAvatarUrl = normalizeAvatarUrl(request == null ? null : request.avatarUrl());

        String resolvedOpenId;
        String resolvedUnionId = null;
        if (StringUtils.hasText(code) && douyinClient.isConfigured()) {
            DouyinClient.DouyinSession session = douyinClient.code2session(code);
            resolvedOpenId = session.openid();
            resolvedUnionId = StringUtils.hasText(session.unionid()) ? session.unionid() : null;
        } else {
            resolvedOpenId = StringUtils.hasText(openId) ? openId.trim() : DEV_OPEN_ID;
        }

        AppUser user = appUserMapper.selectOne(Wrappers.<AppUser>lambdaQuery()
                .eq(AppUser::getOpenId, resolvedOpenId));

        if (user == null) {
            // 首次登录即注册
            user = new AppUser();
            user.setOpenId(resolvedOpenId);
            user.setUnionId(resolvedUnionId);
            user.setNickname(StringUtils.hasText(profileNickname)
                    ? profileNickname : defaultNickname(resolvedOpenId));
            user.setAvatarUrl(profileAvatarUrl);
            user.setAvatarCode(StringUtils.hasText(profileAvatarUrl) ? null : "cat");
            user.setStatus(STATUS_NORMAL);
            user.setTokenVersion(1);
            user.setFirstAuthorizedAt(LocalDateTime.now());
            appUserMapper.insert(user);
        } else {
            boolean syncNickname = StringUtils.hasText(profileNickname)
                    && defaultNickname(resolvedOpenId).equals(user.getNickname());
            boolean syncAvatar = StringUtils.hasText(profileAvatarUrl)
                    && !StringUtils.hasText(user.getAvatarUrl());
            boolean syncUnionId = resolvedUnionId != null && !StringUtils.hasText(user.getUnionId());
            if (syncNickname || syncAvatar || syncUnionId) {
                UpdateWrapper<AppUser> update = new UpdateWrapper<>();
                update.eq("id", user.getId());
                if (syncNickname) {
                    user.setNickname(profileNickname);
                    update.set("nickname", profileNickname);
                }
                if (syncAvatar) {
                    user.setAvatarUrl(profileAvatarUrl);
                    user.setAvatarCode(null);
                    update.set("avatar_url", profileAvatarUrl)
                            .set("avatar_code", null);
                }
                if (syncUnionId) {
                    user.setUnionId(resolvedUnionId);
                    update.set("union_id", resolvedUnionId);
                }
                appUserMapper.update(null, update);
            }
        }

        if (!Integer.valueOf(STATUS_NORMAL).equals(user.getStatus())) {
            throw new BusinessException(ErrorCode.FORBIDDEN, "账号已被封禁，无法登录");
        }

        appUserMapper.update(null, new UpdateWrapper<AppUser>()
                .eq("id", user.getId())
                .set("last_login_at", LocalDateTime.now()));

        String token = jwtTokenService.issueUserToken(user.getId());
        return new AppLoginResponse(user.getId(), token, user.getNickname(),
                user.getAvatarUrl(), user.getAvatarCode());
    }

    private String defaultNickname(String openId) {
        return "用户" + openId.substring(Math.max(0, openId.length() - 4));
    }

    private String normalizeNickname(String nickname) {
        if (!StringUtils.hasText(nickname)) {
            return null;
        }
        String value = nickname.trim();
        return value.length() > 32 ? value.substring(0, 32) : value;
    }

    private String normalizeAvatarUrl(String avatarUrl) {
        if (!StringUtils.hasText(avatarUrl)) {
            return null;
        }
        String value = avatarUrl.trim();
        if (value.length() > 512 || !(value.startsWith("https://") || value.startsWith("http://"))) {
            return null;
        }
        return value;
    }
}
