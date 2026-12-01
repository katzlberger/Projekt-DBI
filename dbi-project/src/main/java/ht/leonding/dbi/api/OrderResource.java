package ht.leonding.dbi.api;

import ht.leonding.dbi.error.InvalidRequestException;
import ht.leonding.dbi.model.order.CreateOrderRequest;
import ht.leonding.dbi.model.order.OrderDTO;
import ht.leonding.dbi.model.order.UpdateOrderStatusRequest;
import ht.leonding.dbi.workload.order.OrderService;
import ht.leonding.dbi.workload.order.OrderStatus;
import jakarta.inject.Inject;
import jakarta.validation.Valid;
import jakarta.ws.rs.Consumes;
import jakarta.ws.rs.DELETE;
import jakarta.ws.rs.GET;
import jakarta.ws.rs.POST;
import jakarta.ws.rs.PUT;
import jakarta.ws.rs.Path;
import jakarta.ws.rs.PathParam;
import jakarta.ws.rs.Produces;
import jakarta.ws.rs.QueryParam;
import jakarta.ws.rs.core.Context;
import jakarta.ws.rs.core.MediaType;
import jakarta.ws.rs.core.Response;
import jakarta.ws.rs.core.UriInfo;

import java.time.LocalDate;
import java.util.List;
import java.util.Locale;

@Path("/api/orders")
@Produces(MediaType.APPLICATION_JSON)
@Consumes(MediaType.APPLICATION_JSON)
public class OrderResource {

    @Inject
    OrderService service;

    @Context
    UriInfo uriInfo;

    @POST
    public Response createOrder(@Valid CreateOrderRequest request) {
        OrderDTO dto = service.createOrder(request);
        return Response.created(uriInfo.getBaseUriBuilder().path("api/orders/{id}").build(dto.id()))
                .entity(dto).build();
    }

    @GET
    @Path("/{orderId}")
    public OrderDTO getOrder(@PathParam("orderId") Long orderId) {
        return service.getOrder(orderId);
    }

    @GET
    public List<OrderDTO> searchOrders(@QueryParam("customerId") Long customerId,
                                       @QueryParam("email") String email,
                                       @QueryParam("status") String status,
                                       @QueryParam("from") LocalDate from,
                                       @QueryParam("to") LocalDate to) {
        OrderStatus parsed = null;
        if (status != null && !status.isBlank()) {
            try {
                parsed = OrderStatus.valueOf(status.trim().toUpperCase(Locale.ROOT));
            } catch (IllegalArgumentException e) {
                throw new InvalidRequestException("Unknown status: " + status);
            }
        }
        return service.searchOrders(customerId, email, parsed, from, to);
    }

    @PUT
    @Path("/{orderId}/status")
    public OrderDTO updateStatus(@PathParam("orderId") Long orderId,
                                 @Valid UpdateOrderStatusRequest request) {
        return service.updateStatus(orderId, request.status());
    }

    @DELETE
    @Path("/{orderId}")
    public OrderDTO cancelOrder(@PathParam("orderId") Long orderId) {
        return service.cancelOrder(orderId);
    }
}