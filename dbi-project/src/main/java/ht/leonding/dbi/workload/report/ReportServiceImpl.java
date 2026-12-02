package ht.leonding.dbi.workload.report;

import ht.leonding.dbi.error.InvalidRequestException;
import ht.leonding.dbi.model.report.CustomerRevenueDTO;
import ht.leonding.dbi.model.report.FlowerDemandDTO;
import ht.leonding.dbi.model.report.UnsoldProductDTO;
import jakarta.enterprise.context.ApplicationScoped;
import jakarta.transaction.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.Comparator;
import java.util.List;

@ApplicationScoped
public class ReportServiceImpl implements ReportService {

    private final ReportRepository repository;

    public ReportServiceImpl(ReportRepository repository) {
        this.repository = repository;
    }

    @Override
    @Transactional
    public List<FlowerDemandDTO> flowerDemand(long maxStems) {
        if (maxStems < 0) {
            throw new InvalidRequestException("maxStems must not be negative");
        }
        return repository.flowerDemand(maxStems).stream()
                .sorted(Comparator.comparing(FlowerDemandDTO::stemsSold).thenComparing(FlowerDemandDTO::name))
                .toList();
    }

    @Override
    @Transactional
    public List<CustomerRevenueDTO> customerRevenue(LocalDate from, LocalDate to, BigDecimal minRevenue) {
        if (from != null && to != null && from.isAfter(to)) {
            throw new InvalidRequestException("'from' must not be after 'to'");
        }
        BigDecimal min = minRevenue == null ? BigDecimal.ZERO : minRevenue;
        if (min.signum() < 0) {
            throw new InvalidRequestException("minRevenue must not be negative");
        }
        return repository.customerRevenue(from, to, min);
    }

    @Override
    @Transactional
    public List<UnsoldProductDTO> unsoldProducts(boolean includeBouquets) {
        return repository.unsoldProducts(includeBouquets).stream()
                .map(p -> new UnsoldProductDTO(p.getId(), p.getName(), p.getProductType(), p.getPrice()))
                .toList();
    }
}