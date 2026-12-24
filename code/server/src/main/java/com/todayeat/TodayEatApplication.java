package com.todayeat;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.boot.context.properties.ConfigurationPropertiesScan;

/**
 * 应用启动类。
 * <p>各业务模块（U1~U7、A1~A9）在 {@code com.todayeat.module} 下按域分包，
 * 数据访问接口统一放在各模块的 {@code repository} 子包中。</p>
 */
@SpringBootApplication
@ConfigurationPropertiesScan
public class TodayEatApplication {

    public static void main(String[] args) {
        SpringApplication.run(TodayEatApplication.class, args);
    }
}