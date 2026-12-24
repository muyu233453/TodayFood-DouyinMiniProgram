package com.todayeat.module.adminauth;

import com.baomidou.mybatisplus.core.toolkit.Wrappers;
import com.todayeat.module.adminauth.entity.AdminUser;
import com.todayeat.module.adminauth.repository.AdminUserMapper;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.context.annotation.Profile;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

/**
 * 开发环境测试账号初始化。
 * <p>仅在 dev profile 下生效，按账号幂等创建，不会覆盖已有账号。</p>
 */
@Slf4j
@Component
@Profile("dev")
@RequiredArgsConstructor
public class DevAdminAccountInitializer implements ApplicationRunner {

    private final AdminUserMapper adminUserMapper;
    private final PasswordEncoder passwordEncoder;

    @Override
    public void run(ApplicationArguments args) {
        // 仅保留超级管理员测试账号，运营账号按需在后台账号管理中添加
        createIfAbsent("admin", "Admin@2026", "超级管理员", 1);
        ensureSuperAdmin("admin");
    }

    /**
     * 确保开发测试账号 admin 始终为启用状态的超级管理员，便于后续开发与联调。
     */
    private void ensureSuperAdmin(String username) {
        AdminUser admin = adminUserMapper.selectOne(Wrappers.<AdminUser>lambdaQuery()
                .eq(AdminUser::getUsername, username));
        if (admin == null) {
            return;
        }
        boolean changed = false;
        if (!Integer.valueOf(1).equals(admin.getRole())) {
            admin.setRole(1);
            changed = true;
        }
        if (!Integer.valueOf(1).equals(admin.getStatus())) {
            admin.setStatus(1);
            changed = true;
        }
        if (changed) {
            adminUserMapper.updateById(admin);
            log.info("已将开发环境测试账号 {} 修正为启用状态的超级管理员", username);
        }
    }

    private void createIfAbsent(String username, String rawPassword, String displayName, int role) {
        Long exists = adminUserMapper.selectCount(Wrappers.<AdminUser>lambdaQuery()
                .eq(AdminUser::getUsername, username));
        if (exists != null && exists > 0) {
            return;
        }
        AdminUser user = new AdminUser();
        user.setUsername(username);
        user.setPasswordHash(passwordEncoder.encode(rawPassword));
        user.setDisplayName(displayName);
        user.setRole(role);
        user.setStatus(1);
        adminUserMapper.insert(user);
        log.info("已创建开发环境测试账号：{} / {}（角色 {}）", username, rawPassword, role);
    }
}