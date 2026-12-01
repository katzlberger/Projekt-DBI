package ht.leonding.dbi.workload.product;

import ht.leonding.dbi.error.ConflictException;
import ht.leonding.dbi.error.InvalidRequestException;
import ht.leonding.dbi.error.NotFoundException;
import ht.leonding.dbi.model.product.BestSellerDTO;
import ht.leonding.dbi.model.product.UpdateProductRequest;
import ht.leonding.dbi.model.product.accessory.AccessoryDTO;
import ht.leonding.dbi.model.product.accessory.CreateAccessoryRequest;
import ht.leonding.dbi.model.product.bouquet.BouquetDTO;
import ht.leonding.dbi.model.product.bouquet.BouquetItemRequest;
import ht.leonding.dbi.model.product.bouquet.CreateBouquetRequest;
import ht.leonding.dbi.model.product.flower.CreateFlowerRequest;
import ht.leonding.dbi.model.product.flower.FlowerDTO;
import ht.leonding.dbi.workload.product.accessory.Accessory;
import ht.leonding.dbi.workload.product.bouquet.Bouquet;
import ht.leonding.dbi.workload.product.flower.Flower;
import jakarta.enterprise.context.ApplicationScoped;
import jakarta.persistence.OptimisticLockException;
import jakarta.transaction.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.function.Function;
import java.util.stream.Collectors;

@ApplicationScoped
public class ProductServiceImpl implements ProductService {

    private final ProductRepository productRepository;
    private final ProductMapper productMapper;

    public ProductServiceImpl(ProductRepository repo, ProductMapper mapper) {
        this.productRepository = repo;
        this.productMapper = mapper;
    }

    @Override
    @Transactional
    public List<Object> listProducts(String type, Boolean active) {
        return productRepository.findAll(resolveType(type), active).stream().map(productMapper::toDTO).toList();
    }

    @Override
    @Transactional
    public Object getProduct(Long productId) {
        return productMapper.toDTO(find(productId));
    }

    @Override
    @Transactional
    public List<FlowerDTO> listAvailableFlowers(String color, boolean availableOnly) {
        return productRepository.findFlowers(color, availableOnly).stream().map(productMapper::toFlowerDTO).toList();
    }

    @Override
    @Transactional
    public List<BouquetDTO> listBouquets() {
        return productRepository.findAllBouquets().stream().map(productMapper::toBouquetDTO).toList();
    }

    @Override
    @Transactional
    public FlowerDTO createFlower(CreateFlowerRequest request) {
        Flower f = new Flower();
        f.setName(request.name());
        f.setPrice(request.price());
        f.setColor(request.color());
        f.setStock(request.stock());
        productRepository.persist(f);
        return productMapper.toFlowerDTO(f);
    }

    @Override
    @Transactional
    public AccessoryDTO createAccessory(CreateAccessoryRequest request) {
        Accessory a = new Accessory();
        a.setName(request.name());
        a.setPrice(request.price());
        a.setType(request.type());
        productRepository.persist(a);
        return productMapper.toAccessoryDTO(a);
    }

    @Override
    @Transactional
    public BouquetDTO createBouquet(CreateBouquetRequest request) {
        Set<Long> ids = new HashSet<>();
        for (BouquetItemRequest item : request.items()) {
            if (!ids.add(item.flowerId())) {
                throw new InvalidRequestException("Flower " + item.flowerId() + " appears more than once");
            }
        }
        Map<Long, Flower> flowers = productRepository.findFlowersByIds(ids).stream()
                .collect(Collectors.toMap(Flower::getId, Function.identity()));

        Bouquet bouquet = new Bouquet();
        bouquet.setName(request.name());
        bouquet.setTemplate(request.template());

        BigDecimal price = BigDecimal.ZERO;
        for (BouquetItemRequest item : request.items()) {
            Flower flower = flowers.get(item.flowerId());
            if (flower == null) {
                throw new NotFoundException("Flower " + item.flowerId() + " not found");
            }
            if (!flower.isActive()) {
                throw new ConflictException("Flower " + item.flowerId() + " is deactivated");
            }
            if (item.quantity() > flower.getStock()) {
                throw new ConflictException("Not enough stock for " + flower.getName());
            }
            bouquet.addItem(flower, item.quantity());
            price = price.add(flower.getPrice().multiply(BigDecimal.valueOf(item.quantity())));
        }
        bouquet.setPrice(price);

        productRepository.persist(bouquet);
        return productMapper.toBouquetDTO(bouquet);
    }

    @Override
    @Transactional
    public Object updateProduct(Long productId, UpdateProductRequest request) {
        Product p = find(productId);
        boolean flowerFields = request.color() != null || request.stock() != null;
        boolean accessoryFields = request.accessoryType() != null;
        boolean bouquetFields = request.template() != null;

        if (p instanceof Flower f) {
            if (accessoryFields || bouquetFields) throw badFields(p);
            if (request.color() != null) f.setColor(request.color());
            if (request.stock() != null) f.setStock(request.stock());
        } else if (p instanceof Accessory a) {
            if (flowerFields || bouquetFields) throw badFields(p);
            if (request.accessoryType() != null) a.setType(request.accessoryType());
        } else if (p instanceof Bouquet b) {
            if (flowerFields || accessoryFields) throw badFields(p);
            if (request.template() != null) b.setTemplate(request.template());
        }
        p.setName(request.name());
        p.setPrice(request.price());
        try {
            productRepository.flush();
        } catch (OptimisticLockException e) {
            throw new ConflictException("Product was changed in the meantime, please reload");
        }
        return productMapper.toDTO(p);
    }

    @Override
    @Transactional
    public Object setProductActive(Long productId, boolean active) {
        Product p = find(productId);
        p.setActive(active);
        return productMapper.toDTO(p);
    }

    @Override
    @Transactional
    public void deleteProduct(Long productId) {
        Product p = find(productId);
        if (productRepository.isReferencedByOrderLine(productId)) {
            throw new ConflictException("Product " + productId + " is part of orders, please deactivate it instead");
        }
        if (p instanceof Flower && productRepository.isFlowerUsedInBouquet(productId)) {
            throw new ConflictException("Flower " + productId + " is used in bouquets");
        }
        productRepository.remove(p);
    }

    @Override
    public List<BestSellerDTO> findBestSellingProducts(LocalDate from, LocalDate to, long minimumQuantity) {
        if (from == null || to == null || from.isAfter(to)) {
            throw new InvalidRequestException("Invalid period");
        }
        if (minimumQuantity < 1) {
            throw new InvalidRequestException("minimumQuantity must be at least 1");
        }
        return productRepository.findBestSellingProducts(
                from.atStartOfDay(), to.plusDays(1).atStartOfDay(), minimumQuantity);
    }

    private InvalidRequestException badFields(Product product) {
        return new InvalidRequestException("Update fields do not match product type "
                + product.getClass().getSimpleName());
    }

    private Product find(Long id) {
        Product p = productRepository.findById(id);
        if (p == null) throw new NotFoundException("Product " + id + " not found");
        return p;
    }

    private Class<? extends Product> resolveType(String type) {
        if (type == null || type.isBlank()) return null;
        return switch (type.toUpperCase()) {
            case "FLOWER" -> Flower.class;
            case "ACCESSORY" -> Accessory.class;
            case "BOUQUET" -> Bouquet.class;
            default -> throw new InvalidRequestException("Unknown product type: " + type);
        };
    }
}