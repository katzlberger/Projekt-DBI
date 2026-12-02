package ht.leonding.dbi.workload.report;

import ht.leonding.dbi.model.report.CustomerRevenueDTO;
import ht.leonding.dbi.model.report.FlowerDemandDTO;
import ht.leonding.dbi.model.report.UnsoldProductDTO;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

public interface ReportService {

    List<FlowerDemandDTO> flowerDemand(long maxStems);

    List<CustomerRevenueDTO> customerRevenue(LocalDate from, LocalDate to, BigDecimal minRevenue);

    List<UnsoldProductDTO> unsoldProducts(boolean includeBouquets);
}