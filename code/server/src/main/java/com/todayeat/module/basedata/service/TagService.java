package com.todayeat.module.basedata.service;

import com.baomidou.mybatisplus.core.toolkit.Wrappers;
import com.todayeat.common.error.BusinessException;
import com.todayeat.common.error.ErrorCode;
import com.todayeat.module.auditlog.service.OperationLogService;
import com.todayeat.module.basedata.dto.TagVO;
import com.todayeat.module.basedata.entity.Tag;
import com.todayeat.module.basedata.repository.TagMapper;
import lombok.RequiredArgsConstructor;
import org.springframework.dao.DuplicateKeyException;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.Map;

/**
 * 标签词条：管理端选择与新建标签。
 */
@Service
@RequiredArgsConstructor
public class TagService {

    private static final int TAG_TYPE_FLAVOR = 1;
    private static final int STATUS_ENABLED = 1;

    private final TagMapper tagMapper;
    private final OperationLogService operationLogService;

    public List<TagVO> listEnabled() {
        return tagMapper.selectList(Wrappers.<Tag>lambdaQuery()
                        .eq(Tag::getStatus, STATUS_ENABLED)
                        .orderByAsc(Tag::getId))
                .stream()
                .map(TagVO::from)
                .toList();
    }

    /**
     * 新建标签；同名标签已存在时直接复用，避免重复词条。
     */
    public TagVO create(String name) {
        String trimmed = name.trim();
        Tag existing = tagMapper.selectOne(Wrappers.<Tag>lambdaQuery()
                .eq(Tag::getName, trimmed)
                .last("LIMIT 1"));
        if (existing != null) {
            if (!Integer.valueOf(STATUS_ENABLED).equals(existing.getStatus())) {
                existing.setStatus(STATUS_ENABLED);
                tagMapper.updateById(existing);
            }
            return TagVO.from(existing);
        }
        Tag tag = new Tag();
        tag.setName(trimmed);
        tag.setTagType(TAG_TYPE_FLAVOR);
        tag.setStatus(STATUS_ENABLED);
        try {
            tagMapper.insert(tag);
        } catch (DuplicateKeyException e) {
            throw new BusinessException(ErrorCode.CONFLICT, "标签已存在，请刷新后选择");
        }
        operationLogService.record("tag", "create", "tag", tag.getId(), Map.of("name", tag.getName()));
        return TagVO.from(tag);
    }
}