package com.todayeat.module.store.controller;

import com.todayeat.common.api.ApiResponse;
import com.todayeat.module.basedata.dto.TagVO;
import com.todayeat.module.store.dto.ShopDishTagsRequest;
import com.todayeat.module.store.dto.ShopDishUpdateRequest;
import com.todayeat.module.store.dto.ShopDishVO;
import com.todayeat.module.store.service.ShopService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

/**
 * 店铺菜品关联维护接口（A3）。
 */
@RestController
@RequestMapping("/api/admin/shop-dishes")
@RequiredArgsConstructor
public class ShopDishController {

    private final ShopService shopService;

    @PutMapping("/{id}")
    public ApiResponse<ShopDishVO> update(@PathVariable Long id,
                                          @Valid @RequestBody ShopDishUpdateRequest request) {
        return ApiResponse.ok(shopService.updateDish(id, request));
    }

    @DeleteMapping("/{id}")
    public ApiResponse<Void> delete(@PathVariable Long id) {
        shopService.deleteDish(id);
        return ApiResponse.ok();
    }

    @PutMapping("/{id}/tags")
    public ApiResponse<List<TagVO>> updateTags(@PathVariable Long id,
                                               @Valid @RequestBody ShopDishTagsRequest request) {
        return ApiResponse.ok(shopService.updateDishTags(id, request.getTagIds()));
    }
}