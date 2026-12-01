package ht.leonding.dbi;

import ht.leonding.dbi.workload.customer.Customer;
import ht.leonding.dbi.workload.order.Order;
import ht.leonding.dbi.workload.product.flower.Flower;
import io.quarkus.narayana.jta.QuarkusTransaction;
import io.quarkus.test.junit.QuarkusTest;
import io.restassured.response.ValidatableResponse;
import jakarta.inject.Inject;
import jakarta.persistence.EntityManager;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;

import static io.restassured.RestAssured.given;
import static org.hamcrest.MatcherAssert.assertThat;
import static org.hamcrest.Matchers.*;
import static org.junit.jupiter.api.Assertions.assertEquals;

@QuarkusTest
class OrderResourceTest {

    private static final BigDecimal PRICE = new BigDecimal("12.50");
    private static final String CARD_NUMBER = "1234567812344242";

    @Inject
    EntityManager em;

    private Long flowerId;
    private String email;

    @BeforeEach
    void setUp() {
        email = "order-" + UUID.randomUUID() + "@test.at";
        flowerId = QuarkusTransaction.requiringNew().call(() -> {
            Flower flower = new Flower();
            flower.setName("Rose " + UUID.randomUUID());
            flower.setColor("Red");
            flower.setPrice(PRICE);
            flower.setStock(10);
            em.persist(flower);
            return flower.getId();
        });
    }

    @AfterEach
    void tearDown() {
        QuarkusTransaction.requiringNew().run(() -> {
            em.createQuery("select o from Order o where o.customer.email = :email", Order.class)
                    .setParameter("email", email)
                    .getResultList()
                    .forEach(em::remove);
            em.flush();
            em.createQuery("select c from Customer c where c.email = :email", Customer.class)
                    .setParameter("email", email)
                    .getResultList()
                    .forEach(em::remove);
            em.flush();
            Flower flower = em.find(Flower.class, flowerId);
            if (flower != null) em.remove(flower);
        });
    }

    // ---------- helpers ----------

    private Map<String, Object> pickupOrder(String payment, int quantity) {
        Map<String, Object> body = new HashMap<>();
        body.put("firstName", "Anna");
        body.put("lastName", "Huber");
        body.put("email", email);
        body.put("fulfillmentType", "PICKUP");
        body.put("deliveryDate", LocalDate.now().plusDays(1).toString());
        body.put("paymentMethod", payment);
        body.put("lines", List.of(Map.of("productId", flowerId, "quantity", quantity)));
        if (payment.equals("CARD")) {
            body.put("cardHolder", "Anna Huber");
            body.put("cardNumber", CARD_NUMBER);
        }
        return body;
    }

    private Map<String, Object> deliveryOrder(int quantity) {
        Map<String, Object> body = pickupOrder("CARD", quantity);
        body.put("fulfillmentType", "DELIVERY");
        body.put("street", "Hauptstr. 1");
        body.put("city", "Hart");
        body.put("zip", "4060");
        return body;
    }

    private ValidatableResponse post(Map<String, Object> body) {
        return given().contentType("application/json").body(body)
                .when().post("/api/orders")
                .then();
    }

    private long createOrder(Map<String, Object> body) {
        Number id = post(body).statusCode(201).extract().path("id");
        return id.longValue();
    }

    private int stock() {
        return QuarkusTransaction.requiringNew().call(() -> em.find(Flower.class, flowerId).getStock());
    }

    // ---------- create ----------

    @Test
    void createOrder_pickupCash_returns201AndReservesStock() {
        post(pickupOrder("CASH", 2))
                .statusCode(201)
                .header("Location", containsString("/api/orders/"))
                .body("status", is("NEW"))
                .body("fulfillmentType", is("PICKUP"))
                .body("deliveryAddress", nullValue())
                .body("lines.size()", is(1))
                .body("lines[0].quantity", is(2))
                .body("lines[0].productType", is("FLOWER"))
                .body("totalPrice", equalTo(25.0f))
                .body("payment.method", is("CASH"))
                .body("payment.status", is("PENDING"));

        assertEquals(8, stock());
    }

    @Test
    void createOrder_pickupCard_isPaidAndKeepsOnlyLastFourDigits() {
        String body = post(pickupOrder("CARD", 1))
                .statusCode(201)
                .body("status", is("PAID"))
                .body("payment.method", is("CARD"))
                .body("payment.status", is("PAID"))
                .body("payment.last4Digits", is("4242"))
                .extract().asString();

        assertThat(body, not(containsString(CARD_NUMBER)));
    }

    @Test
    void createOrder_delivery_storesAddress() {
        post(deliveryOrder(1))
                .statusCode(201)
                .body("fulfillmentType", is("DELIVERY"))
                .body("deliveryAddress.street", is("Hauptstr. 1"))
                .body("deliveryAddress.city", is("Hart"));
    }

    @Test
    void createOrder_sameEmailTwice_reusesCustomerAndAddress() {
        Number first = post(deliveryOrder(1)).statusCode(201).extract().path("customerId");

        Map<String, Object> second = deliveryOrder(1);
        second.put("email", email.toUpperCase());
        Number secondCustomer = post(second).statusCode(201).extract().path("customerId");

        assertEquals(first.longValue(), secondCustomer.longValue());
        given().queryParam("email", email)
                .when().get("/api/customers")
                .then().statusCode(200)
                .body("addresses.size()", is(1));
    }

    // ---------- create: rejected requests ----------

    @Test
    void createOrder_deliveryWithoutAddress_returns400() {
        Map<String, Object> body = pickupOrder("CARD", 1);
        body.put("fulfillmentType", "DELIVERY");

        post(body).statusCode(400).body("message", containsString("address"));
    }

    @Test
    void createOrder_cashWithDelivery_returns400AndRollsBack() {
        Map<String, Object> body = deliveryOrder(1);
        body.put("paymentMethod", "CASH");

        post(body).statusCode(400);

        assertEquals(10, stock());      // stock reservation was rolled back
    }

    @Test
    void createOrder_notEnoughStock_returns409AndKeepsStock() {
        post(pickupOrder("CASH", 11))
                .statusCode(409)
                .body("message", containsString("Not enough stock"));

        assertEquals(10, stock());
    }

    @Test
    void createOrder_unknownProduct_returns404() {
        Map<String, Object> body = pickupOrder("CASH", 1);
        body.put("lines", List.of(Map.of("productId", 999_999, "quantity", 1)));

        post(body).statusCode(404);
    }

    @Test
    void createOrder_sameProductTwice_returns400() {
        Map<String, Object> body = pickupOrder("CASH", 1);
        body.put("lines", List.of(
                Map.of("productId", flowerId, "quantity", 1),
                Map.of("productId", flowerId, "quantity", 2)));

        post(body).statusCode(400);
    }

    @Test
    void createOrder_invalidCardNumber_returns400() {
        Map<String, Object> body = pickupOrder("CARD", 1);
        body.put("cardNumber", "123");

        post(body).statusCode(400);
    }

    @Test
    void createOrder_dateInThePast_returns400() {
        Map<String, Object> body = pickupOrder("CASH", 1);
        body.put("deliveryDate", LocalDate.now().minusDays(1).toString());

        post(body).statusCode(400);
    }

    @Test
    void createOrder_noLines_returns400() {
        Map<String, Object> body = pickupOrder("CASH", 1);
        body.put("lines", List.of());

        post(body).statusCode(400);
    }

    // ---------- read ----------

    @Test
    void getOrder_existing_returnsDetails() {
        long id = createOrder(pickupOrder("CASH", 2));

        given().when().get("/api/orders/{id}", id)
                .then().statusCode(200)
                .body("id", equalTo((int) id))
                .body("status", is("NEW"))
                .body("lines[0].quantity", is(2))
                .body("lines[0].lineTotal", equalTo(25.0f));
    }

    @Test
    void getOrder_unknown_returns404() {
        given().when().get("/api/orders/{id}", 999_999)
                .then().statusCode(404);
    }

    @Test
    void searchOrders_byEmail_returnsOrder() {
        long id = createOrder(pickupOrder("CASH", 1));

        given().queryParam("email", email)
                .when().get("/api/orders")
                .then().statusCode(200)
                .body("size()", is(1))
                .body("[0].id", equalTo((int) id));
    }

    @Test
    void searchOrders_unknownStatus_returns400() {
        given().queryParam("status", "NOPE")
                .when().get("/api/orders")
                .then().statusCode(400);
    }

    @Test
    void order_keepsPriceSnapshotWhenProductPriceChanges() {
        long id = createOrder(pickupOrder("CASH", 1));

        QuarkusTransaction.requiringNew().run(() ->
                em.find(Flower.class, flowerId).setPrice(new BigDecimal("20.00")));

        given().when().get("/api/orders/{id}", id)
                .then().statusCode(200)
                .body("lines[0].unitPrice", equalTo(12.5f))
                .body("totalPrice", equalTo(12.5f));
    }

    // ---------- pay, status, cancel ----------

    @Test
    void cashOrder_fullLifecycle_payThenReadyThenCompleted() {
        long id = createOrder(pickupOrder("CASH", 2));

        given().contentType("application/json")
                .body(Map.of("amountGiven", new BigDecimal("30.00")))
                .when().put("/api/orders/{id}/pay", id)
                .then().statusCode(200)
                .body("status", is("PAID"))
                .body("changeReturned", equalTo(5.0f));

        given().contentType("application/json").body(Map.of("status", "READY"))
                .when().put("/api/orders/{id}/status", id)
                .then().statusCode(200).body("status", is("READY"));

        given().contentType("application/json").body(Map.of("status", "COMPLETED"))
                .when().put("/api/orders/{id}/status", id)
                .then().statusCode(200).body("status", is("COMPLETED"));
    }

    @Test
    void updateStatus_readyBeforePaid_returns400() {
        long id = createOrder(pickupOrder("CASH", 1));

        given().contentType("application/json").body(Map.of("status", "READY"))
                .when().put("/api/orders/{id}/status", id)
                .then().statusCode(400);
    }

    @Test
    void updateStatus_paidIsNotAllowedHere_returns400() {
        long id = createOrder(pickupOrder("CASH", 1));

        given().contentType("application/json").body(Map.of("status", "PAID"))
                .when().put("/api/orders/{id}/status", id)
                .then().statusCode(400);
    }

    @Test
    void cancelOrder_newOrder_restoresStock() {
        long id = createOrder(pickupOrder("CASH", 2));
        assertEquals(8, stock());

        given().when().delete("/api/orders/{id}", id)
                .then().statusCode(200)
                .body("status", is("CANCELLED"));

        assertEquals(10, stock());
    }

    @Test
    void cancelOrder_alreadyPaid_returns400AndKeepsStock() {
        long id = createOrder(pickupOrder("CARD", 1));

        given().when().delete("/api/orders/{id}", id)
                .then().statusCode(400);

        assertEquals(9, stock());
    }

    @Test
    void cancelOrder_twice_returns400AndRestoresStockOnlyOnce() {
        long id = createOrder(pickupOrder("CASH", 2));
        given().when().delete("/api/orders/{id}", id).then().statusCode(200);

        given().when().delete("/api/orders/{id}", id).then().statusCode(400);

        assertEquals(10, stock());
    }
}