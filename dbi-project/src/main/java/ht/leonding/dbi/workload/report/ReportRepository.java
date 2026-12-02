package ht.leonding.dbi.workload.report;

import ht.leonding.dbi.model.report.CustomerRevenueDTO;
import ht.leonding.dbi.model.report.FlowerDemandDTO;
import ht.leonding.dbi.workload.order.OrderStatus;
import ht.leonding.dbi.workload.product.Product;
import jakarta.enterprise.context.ApplicationScoped;
import jakarta.persistence.EntityManager;
import jakarta.persistence.TypedQuery;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;


@ApplicationScoped
public class ReportRepository {

    private final EntityManager em;

    public ReportRepository(EntityManager em) {
        this.em = em;
    }


    public List<FlowerDemandDTO> flowerDemand(long maxStems) {
        return em.createQuery("""
                        select new ht.leonding.dbi.model.report.FlowerDemandDTO(
                            f.id, f.name, f.color, f.stock,
                            sum(case when o.status is not null then bi.quantity * l.quantity else 0 end))
                        from Flower f
                        left join BouquetItem bi on bi.flower.id = f.id
                        left join OrderLine l on l.product.id = bi.bouquet.id
                        left join l.order o on o.status <> :cancelled
                        where f.active = true
                        group by f.id, f.name, f.color, f.stock
                        having sum(case when o.status is not null then bi.quantity * l.quantity else 0 end) <= :maxStems
                        """, FlowerDemandDTO.class)
                .setParameter("cancelled", OrderStatus.CANCELLED)
                .setParameter("maxStems", maxStems)
                .getResultList();
    }


    public List<CustomerRevenueDTO> customerRevenue(LocalDate from, LocalDate to, BigDecimal minRevenue) {
        var hql = new StringBuilder("""
                select new ht.leonding.dbi.model.report.CustomerRevenueDTO(
                    c.id, c.email, count(distinct o.id), sum(l.unitPrice * l.quantity))
                from ht.leonding.dbi.workload.order.Order o
                join o.customer c
                join o.lines l
                where o.status <> :cancelled
                """);
        if (from != null) hql.append(" and o.orderDate >= :from");
        if (to != null) hql.append(" and o.orderDate < :toExclusive");
        hql.append("""

                group by c.id, c.email
                having sum(l.unitPrice * l.quantity) >= :minRevenue
                order by sum(l.unitPrice * l.quantity) desc
                """);

        TypedQuery<CustomerRevenueDTO> query = em.createQuery(hql.toString(), CustomerRevenueDTO.class)
                .setParameter("cancelled", OrderStatus.CANCELLED)
                .setParameter("minRevenue", minRevenue);
        if (from != null) query.setParameter("from", from.atStartOfDay());
        if (to != null) query.setParameter("toExclusive", to.plusDays(1).atStartOfDay());
        return query.getResultList();
    }


    public List<Product> unsoldProducts(boolean includeBouquets) {
        var hql = new StringBuilder("""
                select p from Product p
                where p.active = true
                  and not exists (select 1 from OrderLine l where l.product.id = p.id)
                """);
        if (!includeBouquets) hql.append(" and type(p) <> Bouquet");
        hql.append(" order by p.name");
        return em.createQuery(hql.toString(), Product.class).getResultList();
    }
}