package ht.leonding.dbi.model.product.bouquet;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.Size;

import java.util.List;

public record CreateBouquetRequest(
        @NotBlank @Size(max = 100) String name,
        boolean template,
        @NotEmpty List<@Valid BouquetItemRequest> items
) {
}