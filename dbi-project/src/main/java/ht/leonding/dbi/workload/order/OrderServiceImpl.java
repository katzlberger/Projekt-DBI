package ht.leonding.dbi.workload.order;

import ht.leonding.dbi.error.ConflictException;
import ht.leonding.dbi.error.InvalidRequestException;
import ht.leonding.dbi.error.NotFoundException;
import ht.leonding.dbi.model.order.CreateOrderRequest;
import ht.leonding.dbi.model.order.OrderDTO;
import ht.leonding.dbi.model.order.OrderLineRequest;
import ht.leonding.dbi.workload.customer.Customer;
import ht.leonding.dbi.workload.customer.CustomerRepository;
import ht.leonding.dbi.workload.customer.address.Address;
import ht.leonding.dbi.workload.order.line.OrderLine;
import ht.leonding.dbi.workload.payment.PaymentMethod;
import ht.leonding.dbi.workload.payment.PaymentService;
import ht.leonding.dbi.workload.product.Product;
import ht.leonding.dbi.workload.product.ProductRepository;
import jakarta.enterprise.context.ApplicationScoped;
import jakarta.persistence.OptimisticLockException;
import jakarta.transaction.Transactional;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;

@ApplicationScoped
public class OrderServiceImpl implements OrderService {

    private final OrderRepository orderRepository;
    private final ProductRepository productRepository;
    private final CustomerRepository customerRepository;
    private final PaymentService paymentService;
    private final OrderMapper orderMapper;

    public OrderServiceImpl(OrderRepository orderRepository,
                            ProductRepository productRepository,
                            CustomerRepository customerRepository,
                            PaymentService paymentService,
                            OrderMapper orderMapper) {
        this.orderRepository = orderRepository;
        this.productRepository = productRepository;
        this.customerRepository = customerRepository;
        this.paymentService = paymentService;
        this.orderMapper = orderMapper;
    }

    @Override
    @Transactional
    public OrderDTO createOrder(CreateOrderRequest request) {
        FulfillmentType fulfillmentType = parseFulfillmentType(request.fulfillmentType());
        PaymentMethod paymentMethod = parsePaymentMethod(request.paymentMethod());

        LocalDate deliveryDate = request.deliveryDate();
        if (deliveryDate == null) {
            throw new InvalidRequestException("Date is required");
        }
        if (deliveryDate.isBefore(LocalDate.now())) {
            throw new InvalidRequestException("Date must not be in the past");
        }

        String street = clean(request.street());
        String city = clean(request.city());
        String zip = clean(request.zip());
        if (fulfillmentType == FulfillmentType.DELIVERY && (street == null || city == null || zip == null)) {
            throw new InvalidRequestException("Delivery needs an address (street, city and zip)");
        }

        Map<Long, Product> products = loadProducts(request.lines());

        Customer customer = findOrCreateCustomer(request);
        Address address = fulfillmentType == FulfillmentType.DELIVERY
                ? findOrAddAddress(customer, street, city, zip)
                : null;
        customerRepository.flush();

        Order order = new Order(customer, fulfillmentType, deliveryDate, address);
        for (OrderLineRequest line : request.lines()) {
            Product product = products.get(line.productId());
            order.addLine(new OrderLine(product, line.quantity()));
            product.reserveStock(line.quantity());
        }

        orderRepository.add(order);
        try {
            orderRepository.flush();
        } catch (OptimisticLockException e) {
            throw new ConflictException("Stock changed in the meantime, please try again");
        }

        paymentService.createPayment(order.getId(), paymentMethod,
                request.cardHolder(), request.cardNumber());
        return orderMapper.toDto(order);
    }

    @Override
    @Transactional
    public OrderDTO getOrder(Long orderId) {
        return orderMapper.toDto(findOrThrow(orderId));
    }

    @Override
    @Transactional
    public List<OrderDTO> searchOrders(Long customerId, String email, OrderStatus status,
                                       LocalDate from, LocalDate to) {
        if (from != null && to != null && from.isAfter(to)) {
            throw new InvalidRequestException("Invalid period");
        }
        LocalDateTime fromTime = from == null ? null : from.atStartOfDay();
        LocalDateTime toTime = to == null ? null : to.plusDays(1).atStartOfDay();
        String normalizedEmail = email == null || email.isBlank() ? null : normalizeEmail(email);
        return orderRepository.search(customerId, normalizedEmail, status, fromTime, toTime)
                .stream().map(orderMapper::toDto).toList();
    }

    @Override
    @Transactional
    public OrderDTO updateStatus(Long orderId, String status) {
        Order order = findOrThrow(orderId);
        OrderStatus target = parseStatus(status);
        switch (target) {
            case READY -> order.markReady();
            case COMPLETED -> order.complete();
            default -> throw new InvalidRequestException(
                    "Only READY or COMPLETED can be set here (use /pay and DELETE for the rest)");
        }
        return orderMapper.toDto(order);
    }

    @Override
    @Transactional
    public OrderDTO cancelOrder(Long orderId) {
        Order order = findOrThrow(orderId);
        order.cancel();            // also releases the stock, so nothing else to do here
        return orderMapper.toDto(order);
    }

    private Order findOrThrow(Long orderId) {
        Order order = orderRepository.findByIdWithDetails(orderId);
        if (order == null) {
            throw new NotFoundException("Order " + orderId + " not found");
        }
        return order;
    }

    private Map<Long, Product> loadProducts(List<OrderLineRequest> lines) {
        Map<Long, Product> products = new LinkedHashMap<>();
        for (OrderLineRequest line : lines) {
            if (products.containsKey(line.productId())) {
                throw new InvalidRequestException("Product " + line.productId() + " appears more than once");
            }
            Product product = productRepository.findById(line.productId());
            if (product == null) {
                throw new NotFoundException("Product " + line.productId() + " not found");
            }
            if (!product.isActive()) {
                throw new ConflictException("Product " + line.productId() + " is no longer available");
            }
            products.put(line.productId(), product);
        }
        return products;
    }

    private Customer findOrCreateCustomer(CreateOrderRequest request) {
        String email = normalizeEmail(request.email());
        Customer customer = customerRepository.findByEmail(email);
        if (customer == null) {
            customer = new Customer(clean(request.firstName()), request.lastName().trim(), email);
            customerRepository.add(customer);
        }
        return customer;
    }

    private Address findOrAddAddress(Customer customer, String street, String city, String zip) {
        return customer.getAddresses().stream()
                .filter(a -> a.getStreet().equalsIgnoreCase(street)
                        && a.getCity().equalsIgnoreCase(city)
                        && a.getZip().equalsIgnoreCase(zip))
                .findFirst()
                .orElseGet(() -> {
                    Address address = new Address(street, city, zip);
                    customer.addAddress(address);
                    return address;
                });
    }

    private static String normalizeEmail(String email) {
        return email.trim().toLowerCase(Locale.ROOT);
    }

    private static String clean(String value) {
        return value == null || value.isBlank() ? null : value.trim();
    }

    private FulfillmentType parseFulfillmentType(String value) {
        try {
            return FulfillmentType.valueOf(value.trim().toUpperCase(Locale.ROOT));
        } catch (IllegalArgumentException | NullPointerException e) {
            throw new InvalidRequestException("Unknown fulfillment type: " + value);
        }
    }

    private PaymentMethod parsePaymentMethod(String value) {
        try {
            return PaymentMethod.valueOf(value.trim().toUpperCase(Locale.ROOT));
        } catch (IllegalArgumentException | NullPointerException e) {
            throw new InvalidRequestException("Unknown payment method: " + value);
        }
    }

    private OrderStatus parseStatus(String value) {
        try {
            return OrderStatus.valueOf(value.trim().toUpperCase(Locale.ROOT));
        } catch (IllegalArgumentException | NullPointerException e) {
            throw new InvalidRequestException("Unknown status: " + value);
        }
    }
}