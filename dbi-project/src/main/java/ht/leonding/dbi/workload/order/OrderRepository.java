package ht.leonding.dbi.workload.order;

import java.time.LocalDateTime;
import java.util.List;

public interface OrderRepository {

    Order findById(Long id);

    void add(Order order);

    void flush();

    Order findByIdWithDetails(Long id);

    List<Order> search(Long customerId, String email, OrderStatus status,
                       LocalDateTime from, LocalDateTime toExclusive);
}