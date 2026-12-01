package ht.leonding.dbi.model.order;

import jakarta.validation.Valid;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.FutureOrPresent;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

import java.time.LocalDate;
import java.util.List;

public record CreateOrderRequest(
        @Size(max = 100) String firstName,
        @NotBlank @Size(max = 100) String lastName,
        @NotBlank @Email @Size(max = 120) String email,
        @Size(max = 120) String street,
        @Size(max = 80) String city,
        @Size(max = 10) String zip,
        @NotBlank String fulfillmentType,
        @NotNull @FutureOrPresent LocalDate deliveryDate,
        @NotBlank String paymentMethod,
        @Size(max = 100) String cardHolder,
        @Pattern(regexp = "\\d{16}") String cardNumber,
        @NotEmpty List<@Valid OrderLineRequest> lines
) {
}