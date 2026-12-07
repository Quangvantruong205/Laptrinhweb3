package com.fashionshop.product.image.api;

import com.fashionshop.product.image.application.ImageAdminService;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
class AdminImageController {

    private final ImageAdminService images;

    AdminImageController(ImageAdminService images) {
        this.images = images;
    }

    @DeleteMapping("/api/v1/admin/images/{imageId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void remove(@PathVariable UUID imageId) {
        images.remove(imageId);
    }
}
