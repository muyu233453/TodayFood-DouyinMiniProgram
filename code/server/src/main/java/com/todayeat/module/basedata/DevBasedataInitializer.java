package com.todayeat.module.basedata;

import com.todayeat.module.basedata.entity.Region;
import com.todayeat.module.basedata.entity.ShopCategory;
import com.todayeat.module.basedata.repository.RegionMapper;
import com.todayeat.module.basedata.repository.ShopCategoryMapper;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.context.annotation.Profile;
import org.springframework.stereotype.Component;

/**
 * 开发环境基础数据兜底。
 * <p>分类与区域管理页面尚未开发，先确保存在一条默认记录，使店铺可以录入；
 * 后续 A5 基础数据上线后由后台自行维护。</p>
 */
@Slf4j
@Component
@Profile("dev")
@RequiredArgsConstructor
public class DevBasedataInitializer implements ApplicationRunner {

    private final ShopCategoryMapper shopCategoryMapper;
    private final RegionMapper regionMapper;

    @Override
    public void run(ApplicationArguments args) {
        if (shopCategoryMapper.selectCount(null) == 0) {
            ShopCategory category = new ShopCategory();
            category.setName("未分类");
            category.setSortOrder(0);
            category.setStatus(1);
            shopCategoryMapper.insert(category);
            log.info("已创建默认店铺分类：未分类");
        }
        if (regionMapper.selectCount(null) == 0) {
            Region region = new Region();
            region.setName("默认区域");
            region.setAdcode("000000");
            region.setLevel(2);
            region.setSortOrder(0);
            region.setStatus(1);
            regionMapper.insert(region);
            log.info("已创建默认区域：默认区域");
        }
    }
}