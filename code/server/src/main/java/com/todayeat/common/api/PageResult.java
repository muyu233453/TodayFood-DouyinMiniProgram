package com.todayeat.common.api;

import com.baomidou.mybatisplus.core.metadata.IPage;
import lombok.Getter;

import java.util.List;

/**
 * 统一分页响应结构。
 *
 * @param <T> 列表元素类型
 */
@Getter
public class PageResult<T> {

    /** 当前页数据 */
    private final List<T> records;

    /** 总记录数 */
    private final long total;

    /** 当前页码，从 1 开始 */
    private final long page;

    /** 每页条数 */
    private final long pageSize;

    private PageResult(List<T> records, long total, long page, long pageSize) {
        this.records = records;
        this.total = total;
        this.page = page;
        this.pageSize = pageSize;
    }

    public static <T> PageResult<T> of(IPage<T> page) {
        return new PageResult<>(page.getRecords(), page.getTotal(), page.getCurrent(), page.getSize());
    }

    public static <T> PageResult<T> of(List<T> records, long total, long page, long pageSize) {
        return new PageResult<>(records, total, page, pageSize);
    }
}