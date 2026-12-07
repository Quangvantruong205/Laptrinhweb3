package com.fashionshop.product.internal.api;

import com.fashionshop.product.internal.application.VariantSnapshots;
import com.fashionshop.product.internal.application.VariantSnapshots.VariantSnapshot;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.util.List;
import java.util.UUID;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RestController;

@RestController
class InternalVariantController {

    private final VariantSnapshots snapshots;

    InternalVariantController(VariantSnapshots snapshots) {
        this.snapshots = snapshots;
    }

    @PostMapping("/internal/v1/variants/batch-get")
    BatchGetResponse batchGet(@Valid @RequestBody BatchGetRequest request) {
        return new BatchGetResponse(snapshots.of(request.variantIds()));
    }

    record BatchGetRequest(
            @NotEmpty(message = "Cần ít nhất một biến thể") @Size(max = 100, message = "Tối đa 100 biến thể mỗi lần")
            List<@NotNull UUID> variantIds) {}

    record BatchGetResponse(List<VariantSnapshot> items) {}
}
