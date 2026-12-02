package ht.leonding.dbi.model.report;

import java.math.BigDecimal;

public record UnsoldProductDTO(Long id, String name, String type, BigDecimal price) {
}