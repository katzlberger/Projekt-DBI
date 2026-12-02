package ht.leonding.dbi.model.report;

import java.math.BigDecimal;

public record CustomerRevenueDTO(Long customerId, String email, Long orderCount, BigDecimal revenue) {
}