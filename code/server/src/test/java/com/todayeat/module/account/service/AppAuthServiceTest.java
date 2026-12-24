package com.todayeat.module.account.service;

import com.todayeat.infra.douyin.DouyinClient;
import com.todayeat.module.account.dto.AppLoginRequest;
import com.todayeat.module.account.dto.AppLoginResponse;
import com.todayeat.module.account.entity.AppUser;
import com.todayeat.module.account.repository.AppUserMapper;
import com.todayeat.security.JwtTokenService;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class AppAuthServiceTest {

    @Mock
    private AppUserMapper appUserMapper;

    @Mock
    private JwtTokenService jwtTokenService;

    @Mock
    private DouyinClient douyinClient;

    @InjectMocks
    private AppAuthService appAuthService;

    @Test
    void shouldReplaceGeneratedNicknameWithAuthorizedProfile() {
        AppUser user = existingUser("用户Yp7p", null);
        when(appUserMapper.selectOne(any())).thenReturn(user);
        when(jwtTokenService.issueUserToken(7L)).thenReturn("token");

        AppLoginResponse response = appAuthService.login(new AppLoginRequest(
                null, "openid-Yp7p", "抖音真实昵称", "https://example.com/avatar.jpg"));

        assertThat(response.nickname()).isEqualTo("抖音真实昵称");
        assertThat(response.avatarUrl()).isEqualTo("https://example.com/avatar.jpg");
        assertThat(user.getAvatarCode()).isNull();
    }

    @Test
    void shouldNotOverwriteCustomNickname() {
        AppUser user = existingUser("用户自己修改的昵称", null);
        when(appUserMapper.selectOne(any())).thenReturn(user);
        when(jwtTokenService.issueUserToken(7L)).thenReturn("token");

        AppLoginResponse response = appAuthService.login(new AppLoginRequest(
                null, "openid-Yp7p", "抖音真实昵称", "https://example.com/avatar.jpg"));

        assertThat(response.nickname()).isEqualTo("用户自己修改的昵称");
        assertThat(response.avatarUrl()).isEqualTo("https://example.com/avatar.jpg");
    }

    private AppUser existingUser(String nickname, String avatarUrl) {
        AppUser user = new AppUser();
        user.setId(7L);
        user.setOpenId("openid-Yp7p");
        user.setNickname(nickname);
        user.setAvatarCode("cat");
        user.setAvatarUrl(avatarUrl);
        user.setStatus(1);
        user.setTokenVersion(1);
        return user;
    }
}
