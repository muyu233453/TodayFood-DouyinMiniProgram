package com.todayeat.config;

import lombok.Getter;
import lombok.Setter;
import org.springframework.boot.context.properties.ConfigurationProperties;

import java.util.ArrayList;
import java.util.List;

/**
 * 应用级业务参数（S4 参数配置）。
 */
@Getter
@Setter
@ConfigurationProperties(prefix = "app")
public class AppProperties {

    /** 抽取半径（公里），默认 3 */
    private int drawRadiusKm = 3;

    /** 浏览历史上限 */
    private int historyLimit = 100;

    /** 默认分页大小 */
    private int pageSize = 20;

    /** 教程 Tab 是否开放（首版关闭，二期开启） */
    private boolean tutorialTabEnabled = false;

    /** 预设头像编码列表 */
    private List<String> avatarCodes = new ArrayList<>();
}