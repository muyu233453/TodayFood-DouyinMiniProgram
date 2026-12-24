package com.todayeat.module.basedata.dto;

import com.todayeat.module.basedata.entity.Tag;

/**
 * 标签词条精简信息。
 */
public record TagVO(Long id, String name) {

    public static TagVO from(Tag tag) {
        return new TagVO(tag.getId(), tag.getName());
    }
}