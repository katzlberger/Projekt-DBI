package ht.leonding.dbi.api;

import ht.leonding.dbi.model.report.CustomerRevenueDTO;
import ht.leonding.dbi.model.report.FlowerDemandDTO;
import ht.leonding.dbi.model.report.UnsoldProductDTO;
import ht.leonding.dbi.workload.report.ReportService;
import jakarta.ws.rs.DefaultValue;
import jakarta.ws.rs.GET;
import jakarta.ws.rs.Path;
import jakarta.ws.rs.Produces;
import jakarta.ws.rs.QueryParam;
import jakarta.ws.rs.core.MediaType;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

@Path("/api/reports")
@Produces(MediaType.APPLICATION_JSON)
public class ReportResource {

    private final ReportService service;

    public ReportResource(ReportService service) {
        this.service = service;
    }

    /** GET /api/reports/flower-demand?maxStems=5 */
    @GET
    @Path("/flower-demand")
    public List<FlowerDemandDTO> flowerDemand(@QueryParam("maxStems") @DefaultValue("5") long maxStems) {
        return service.flowerDemand(maxStems);
    }

    /** GET /api/reports/customer-revenue?from=2026-01-01&to=2026-12-31&minRevenue=50 */
    @GET
    @Path("/customer-revenue")
    public List<CustomerRevenueDTO> customerRevenue(@QueryParam("from") LocalDate from,
                                                    @QueryParam("to") LocalDate to,
                                                    @QueryParam("minRevenue") @DefaultValue("0") BigDecimal minRevenue) {
        return service.customerRevenue(from, to, minRevenue);
    }

    /** GET /api/reports/unsold-products?includeBouquets=false */
    @GET
    @Path("/unsold-products")
    public List<UnsoldProductDTO> unsoldProducts(@QueryParam("includeBouquets") @DefaultValue("false") boolean includeBouquets) {
        return service.unsoldProducts(includeBouquets);
    }
}