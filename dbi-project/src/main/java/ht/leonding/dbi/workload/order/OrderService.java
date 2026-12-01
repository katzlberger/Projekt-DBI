package ht.leonding.dbi.workload.order;

import ht.leonding.dbi.model.order.CreateOrderRequest;
import ht.leonding.dbi.model.order.OrderDTO;

import java.time.LocalDate;
import java.util.List;

public interface OrderService {

    OrderDTO createOrder(CreateOrderRequest request);

    OrderDTO getOrder(Long orderId);

    List<OrderDTO> searchOrders(Long customerId, String email, OrderStatus status,
                                LocalDate from, LocalDate to);

    OrderDTO updateStatus(Long orderId, String status);

    OrderDTO cancelOrder(Long orderId);
}