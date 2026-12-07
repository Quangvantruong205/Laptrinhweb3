package com.fashionshop.product;

import static org.hamcrest.Matchers.contains;
import static org.springframework.http.HttpHeaders.AUTHORIZATION;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.fashionshop.platform.test.TestSecurity;
import java.util.Collections;
import java.util.List;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.springframework.test.web.servlet.ResultActions;

class InternalVariantTest extends ProductIntegrationTest {

    @Test
    void batchGetReturnsSnapshotsInTheRequestedOrder() throws Exception {
        CreatedProduct product = product(newCategory(null), "Áo Len " + token())
                .variant("Xám", "#808080", "M", 350000, 420000L)
                .variant("Be", "#D8C3A5", "L", 360000, null)
                .image("https://img.test/len.jpg", null)
                .image("https://img.test/xam.jpg", "Xám")
                .active();
        UUID grey = product.variantIds().get(0);
        UUID beige = product.variantIds().get(1);
        updateVariant(beige, mapOf("price", 360000, "status", "INACTIVE")).andExpect(status().isOk());

        batchGet(List.of(beige, grey, beige))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.items[*].variantId").value(contains(beige.toString(), grey.toString())))
                .andExpect(jsonPath("$.items[0].productSlug").value(product.slug()))
                .andExpect(jsonPath("$.items[0].imageUrl").value("https://img.test/len.jpg"))
                .andExpect(jsonPath("$.items[0].variantStatus").value("INACTIVE"))
                .andExpect(jsonPath("$.items[0].purchasable").value(false))
                .andExpect(jsonPath("$.items[1].color").value("Xám"))
                .andExpect(jsonPath("$.items[1].colorHex").value("#808080"))
                .andExpect(jsonPath("$.items[1].size").value("M"))
                .andExpect(jsonPath("$.items[1].price").value(350000))
                .andExpect(jsonPath("$.items[1].compareAtPrice").value(420000))
                .andExpect(jsonPath("$.items[1].imageUrl").value("https://img.test/xam.jpg"))
                .andExpect(jsonPath("$.items[1].productStatus").value("ACTIVE"))
                .andExpect(jsonPath("$.items[1].purchasable").value(true));

        changeStatus(product.id(), "INACTIVE").andExpect(status().isOk());
        batchGet(List.of(grey))
                .andExpect(jsonPath("$.items[0].productStatus").value("INACTIVE"))
                .andExpect(jsonPath("$.items[0].purchasable").value(false));
    }

    @Test
    void unknownVariantsAreNamed() throws Exception {
        CreatedProduct product = product(newCategory(null), "Mũ " + token())
                .variant("Đen", null, 50000)
                .draft();
        UUID unknown = UUID.randomUUID();

        batchGet(List.of(product.variantIds().get(0), unknown))
                .andExpect(status().isUnprocessableEntity())
                .andExpect(jsonPath("$.code").value("INVALID_VARIANT"))
                .andExpect(jsonPath("$.variantIds").value(contains(unknown.toString())));
    }

    @Test
    void theRequestNeedsOneToAHundredIds() throws Exception {
        batchGet(List.of()).andExpect(status().isBadRequest());
        batchGet(Collections.nCopies(101, UUID.randomUUID())).andExpect(status().isBadRequest());
        mvc.perform(withJson(post("/internal/v1/variants/batch-get"), mapOf("variantIds", List.of(UUID.randomUUID())))
                        .header(AUTHORIZATION, admin()))
                .andExpect(status().isUnauthorized());
    }

    private ResultActions batchGet(List<UUID> variantIds) throws Exception {
        return mvc.perform(withJson(post("/internal/v1/variants/batch-get"), mapOf("variantIds", variantIds))
                .header(AUTHORIZATION, "Bearer " + TestSecurity.serviceToken("order-service", "product-service")));
    }
}
